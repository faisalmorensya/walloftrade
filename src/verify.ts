import { verifyMessage } from "viem";
import { Env } from "./types";
import { hashEmail, hashWallet, hashWithPepper, maskWallet } from "./auth";

const ALLOWED_DKIM_DOMAINS: Record<string, string> = {
  "ftmo.com": "FTMO",
  "riseworks.io": "Riseworks",
  "fundednext.com": "FundedNext",
  "tradeify.co": "Tradeify",
  "topstep.com": "Topstep",
  "wise.com": "Wise",
  "vestmarkets.com": "Vest Markets",
  "lucidtrading.com": "Lucid Trading",
  "myfundedfutures.com": "MyFundedFutures",
  "apextraderfunding.com": "Apex",
};

function matchAllowedDkimDomain(domain: string): string | null {
  const d = domain.toLowerCase();
  if (ALLOWED_DKIM_DOMAINS[d]) return ALLOWED_DKIM_DOMAINS[d];
  for (const [root, firm] of Object.entries(ALLOWED_DKIM_DOMAINS)) {
    if (d.endsWith("." + root)) return firm;
  }
  return null;
}

// Verified prop-firm / payout-rail on-chain treasury senders (lowercase 0x addresses).
// Transfers from addresses not in this map are honestly labeled "On-Chain · Self-Reported Source".
const KNOWN_PAYOUT_SENDERS: Record<string, string> = {};

const PAYOUT_INTENT_RE =
  /\b(payout|withdrawal|withdraw|profit\s*split|payment\s+sent|payment\s+completed|funds\s+(?:sent|transferred)|transfer\s+completed|disbursement|you\s+(?:have\s+)?received|you['’]ve\s+received|sent\s+you|paid\s+you|has\s+been\s+sent|on\s+its\s+way|reward\s+(?:approved|sent|paid|processed)|payout\s+(?:approved|processed|completed|sent))\b/i;

const NON_PAYOUT_SUBJECT_RE =
  /\b(order\s+confirm|purchase\s+receipt|challenge\s+purchased|evaluation\s+purchased|subscription|coupon|promo\s+code|%\s*off|discount|reset\s+fee|welcome\s+to|newsletter|black\s+friday|flash\s+sale|special\s+offer)\b/i;

function hasPayoutIntent(subject: string, body: string): { ok: boolean; error?: string } {
  const subj = subject || "";
  const combined = `${subj}\n${body}`;
  const subjHasPayout = /\b(payout|withdrawal|profit\s*split|payment\s+sent|received|disbursement|paid)\b/i.test(subj);
  if (NON_PAYOUT_SUBJECT_RE.test(subj) && !subjHasPayout) {
    return {
      ok: false,
      error: "This looks like a purchase receipt or promo email rather than a payout confirmation.",
    };
  }
  if (!PAYOUT_INTENT_RE.test(combined)) {
    return {
      ok: false,
      error: "Could not confirm payout intent in this email (expected a payout, withdrawal, or transfer confirmation).",
    };
  }
  return { ok: true };
}

interface ChainConfig {
  key: "arb" | "base";
  name: string;
  rpcs: string[];
  stablecoins: Record<string, string>; // lowercase 6-decimal stablecoin contract -> symbol
}

const CHAINS: Record<"arb" | "base", ChainConfig> = {
  arb: {
    key: "arb",
    name: "Arbitrum One",
    rpcs: [
      "https://arbitrum-one-rpc.publicnode.com",
      "https://1rpc.io/arb",
      "https://arb-pokt.nodies.app",
      "https://arbitrum.llamarpc.com",
      "https://arb1.arbitrum.io/rpc",
    ],
    stablecoins: {
      "0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9": "USDT0",
      "0xaf88d065e77c8cc2239327c5edb3a432268e5831": "USDC",
      "0xff970a61a04b1ca14834a43f5de4533ebddb5cc8": "USDC.e",
    },
  },
  base: {
    key: "base",
    name: "Base",
    rpcs: [
      "https://base-rpc.publicnode.com",
      "https://1rpc.io/base",
      "https://mainnet.base.org",
      "https://base.llamarpc.com",
    ],
    stablecoins: {
      "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913": "USDC",
      "0xd9aaec86b65d86f6a7b5b1b0c42ffa531710b6ca": "USDbC",
    },
  },
};

const ERC20_TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export interface VerifyResult {
  ok: boolean;
  error?: string;
  firm?: string;
  amountCents?: number;
  tier?: 1 | 2 | 3;
  label?: string;
  network?: string;
  tokenSymbol?: string;
  proofHash?: string;
  trail?: string[];
}

export function sanitizeFirm(input: string, fallback = "Prop Firm"): string {
  const cleaned = (input || "").replace(/[\r\n\t<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return cleaned || fallback;
}

export function extractTxHash(input: string): string | null {
  const match = input.trim().match(/0x[0-9a-fA-F]{64}/);
  return match ? match[0].toLowerCase() : null;
}

function detectPreferredChains(input: string): Array<"arb" | "base"> {
  const lower = input.toLowerCase();
  if (lower.includes("basescan.org")) return ["base"];
  if (lower.includes("arbiscan.io")) return ["arb"];
  return ["arb", "base"];
}

export function buildWalletSignMessage(handle: string, nonce: string): string {
  return `walloftrade wallet ownership proof\nHandle: @${handle}\nNonce: ${nonce}\n\nYour full wallet address is never stored — only a one-way cryptographic hash.`;
}

export async function verifyWalletOwnership(
  address: string,
  signature: string,
  handle: string,
  nonce: string,
  env: Env
): Promise<{ ok: boolean; walletHash?: string; walletMask?: string; error?: string }> {
  const cleanAddr = address.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(cleanAddr)) {
    return { ok: false, error: "Invalid EVM wallet address." };
  }
  if (!/^0x[0-9a-fA-F]{130}$/.test(signature.trim())) {
    return { ok: false, error: "Invalid wallet signature." };
  }

  const message = buildWalletSignMessage(handle, nonce);
  try {
    const valid = await verifyMessage({
      address: cleanAddr as `0x${string}`,
      message,
      signature: signature.trim() as `0x${string}`,
    });
    if (!valid) return { ok: false, error: "Wallet signature did not match address." };
  } catch {
    return { ok: false, error: "Could not verify wallet signature." };
  }

  // Zero-storage: hash immediately in-memory and drop raw address
  const walletHash = await hashWallet(cleanAddr, env);
  const walletMask = maskWallet(cleanAddr);
  return { ok: true, walletHash, walletMask };
}

function parseDkimTags(headerVal: string): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const part of headerVal.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    tags[part.slice(0, idx).trim().toLowerCase()] = part.slice(idx + 1).trim();
  }
  return tags;
}

function b64ToBytes(b64: string): Uint8Array | null {
  try {
    const clean = b64.replace(/\s+/g, "");
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

interface RawHeader {
  name: string;
  lowerName: string;
  raw: string;
  value: string;
}

function parseRawHeaders(rawHeaderBlock: string): RawHeader[] {
  const lines = rawHeaderBlock.replace(/\r\n/g, "\n").split("\n");
  const headers: RawHeader[] = [];
  for (const line of lines) {
    if (/^[ \t]/.test(line) && headers.length > 0) {
      headers[headers.length - 1].raw += "\r\n" + line;
      headers[headers.length - 1].value += "\r\n" + line;
    } else {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const name = line.slice(0, idx);
      headers.push({
        name,
        lowerName: name.trim().toLowerCase(),
        raw: line,
        value: line.slice(idx + 1),
      });
    }
  }
  return headers;
}

function canonicalizeBody(rawBody: string, mode: "relaxed" | "simple"): string {
  const normalized = rawBody.replace(/\r?\n/g, "\r\n");
  const lines = normalized.split("\r\n");

  if (mode === "relaxed") {
    for (let i = 0; i < lines.length; i++) {
      lines[i] = lines[i].replace(/[ \t]+/g, " ").replace(/[ \t]+$/, "");
    }
  }

  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  if (lines.length === 0) {
    return mode === "simple" ? "\r\n" : "";
  }
  return lines.join("\r\n") + "\r\n";
}

function canonicalizeHeader(rawHeader: string, mode: "relaxed" | "simple"): string {
  if (mode === "simple") return rawHeader;
  const idx = rawHeader.indexOf(":");
  if (idx === -1) return rawHeader;
  const name = rawHeader.slice(0, idx).trim().toLowerCase();
  const value = rawHeader
    .slice(idx + 1)
    .replace(/\r\n[ \t]+/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
  return `${name}:${value}`;
}

function stripDkimBTag(rawDkimHeader: string): string {
  return rawDkimHeader.replace(/(\bb\s*=\s*)([A-Za-z0-9+/=\s\r\n]*?)(?=;|$)/i, "$1");
}

async function lookupDkimPublicKey(selector: string, domain: string): Promise<string | null> {
  const q = `${selector}._domainkey.${domain}`;
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(q)}&type=TXT`, {
    headers: { Accept: "application/dns-json" },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { Answer?: Array<{ data: string }> };
  const txt = (data.Answer || []).map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s*"/g, "")).join("");
  const match = txt.match(/p=([A-Za-z0-9+/=]+)/);
  return match ? match[1] : null;
}

function decodeQuotedPrintable(input: string): string {
  const joined = input.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < joined.length; i++) {
    if (joined[i] === "=" && i + 2 < joined.length && /^[0-9a-fA-F]{2}$/.test(joined.slice(i + 1, i + 3))) {
      bytes.push(parseInt(joined.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(joined.charCodeAt(i) & 0xff);
    }
  }
  return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
}

function decodePart(encoding: string, content: string): string {
  const enc = encoding.trim().toLowerCase();
  if (enc === "base64") {
    const bytes = b64ToBytes(content);
    if (bytes) return new TextDecoder("utf-8").decode(bytes);
  }
  if (enc === "quoted-printable") {
    return decodeQuotedPrintable(content);
  }
  return content;
}

function stripHtml(input: string): string {
  return input
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#36;|&#x24;|&dollar;/gi, "$")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ");
}

function decodeEmailBody(headers: RawHeader[], rawBody: string): string {
  const ctHeader = headers.find((h) => h.lowerName === "content-type")?.value || "";
  const cteHeader = headers.find((h) => h.lowerName === "content-transfer-encoding")?.value || "";
  const boundaryMatch = ctHeader.match(/boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i);

  if (!boundaryMatch) {
    return stripHtml(decodePart(cteHeader, rawBody));
  }

  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const parts = rawBody.split(`--${boundary}`);
  const decodedParts: string[] = [];

  for (const part of parts) {
    if (!part.trim() || part.trim().startsWith("--")) continue;
    let pSplit = part.indexOf("\r\n\r\n");
    let pSep = 4;
    if (pSplit === -1) {
      pSplit = part.indexOf("\n\n");
      pSep = 2;
    }
    if (pSplit === -1) continue;
    const pHeaders = parseRawHeaders(part.slice(0, pSplit));
    const pBody = part.slice(pSplit + pSep);
    const pCt = (pHeaders.find((h) => h.lowerName === "content-type")?.value || "").toLowerCase();
    const pCte = pHeaders.find((h) => h.lowerName === "content-transfer-encoding")?.value || "";

    if (pCt.includes("multipart/")) {
      decodedParts.push(decodeEmailBody(pHeaders, pBody));
    } else if (!pCt || pCt.includes("text/plain") || pCt.includes("text/html")) {
      decodedParts.push(stripHtml(decodePart(pCte, pBody)));
    }
  }

  return decodedParts.length > 0 ? decodedParts.join("\n") : stripHtml(rawBody);
}

function extractAmountCents(text: string): number | null {
  const patterns = [
    /\$\s?([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/,
    /([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,6})?|[0-9]+(?:\.[0-9]{1,6})?)\s*(?:USDC|USDT0?|USD)\b/i,
    /\b(?:USD|USDC|USDT0?)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,6})?|[0-9]+(?:\.[0-9]{1,6})?)/i,
  ];
  for (const re of patterns) {
    const match = text.match(re);
    if (!match) continue;
    const num = Number(match[1].replace(/,/g, ""));
    if (Number.isFinite(num) && num > 0) return Math.round(num * 100);
  }
  return null;
}

/**
 * Tier 1: Cryptographically verifies a raw .eml DKIM RSA-SHA256 signature & body hash
 * against live DNS-over-HTTPS + checks To: matches trader's email_hash.
 * Raw .eml is processed strictly in-memory and never persisted (0 B PII).
 */
export async function verifyDkimEml(
  rawEml: string,
  expectedEmailHash: string,
  selectedFirm: string,
  env: Env
): Promise<VerifyResult> {
  let splitIdx = rawEml.indexOf("\r\n\r\n");
  let sepLen = 4;
  if (splitIdx === -1) {
    splitIdx = rawEml.indexOf("\n\n");
    sepLen = 2;
  }
  if (splitIdx === -1) return { ok: false, error: "Invalid .eml file format." };

  const rawHeaderBlock = rawEml.slice(0, splitIdx);
  const rawBody = rawEml.slice(splitIdx + sepLen);
  const headers = parseRawHeaders(rawHeaderBlock);

  // Pick the DKIM-Signature header whose signing domain (d=) is in our allowlist
  const dkimHeaders = headers.filter((h) => h.lowerName === "dkim-signature");
  if (dkimHeaders.length === 0) {
    return { ok: false, error: "Missing DKIM-Signature header in .eml file." };
  }

  let matchedDkim: { header: RawHeader; tags: Record<string, string>; domain: string; defaultFirm: string } | null = null;
  let lastDomain = "";

  for (const h of dkimHeaders) {
    const unfolded = h.value.replace(/\r?\n[ \t]+/g, " ");
    const tags = parseDkimTags(unfolded);
    const domain = (tags["d"] || "").toLowerCase();
    lastDomain = domain || lastDomain;
    const defaultFirm = matchAllowedDkimDomain(domain);
    if (defaultFirm) {
      matchedDkim = { header: h, tags, domain, defaultFirm };
      break;
    }
  }

  if (!matchedDkim) {
    return { ok: false, error: `Unsupported sender domain: ${lastDomain || "unknown"}` };
  }

  const { header: dkimHeader, tags, domain } = matchedDkim;
  const selector = tags["s"] || "";
  const algo = (tags["a"] || "rsa-sha256").toLowerCase();
  const bhExpected = (tags["bh"] || "").replace(/\s+/g, "");
  const sigB64 = (tags["b"] || "").replace(/\s+/g, "");
  const signedHeaderNames = (tags["h"] || "")
    .split(":")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (algo !== "rsa-sha256") {
    return { ok: false, error: `Unsupported DKIM algorithm: ${algo}. Only rsa-sha256 is accepted.` };
  }
  if (tags["l"]) {
    return { ok: false, error: "DKIM body-length tag (l=) is not permitted for security reasons." };
  }
  if (!selector || !sigB64 || !bhExpected || signedHeaderNames.length === 0) {
    return { ok: false, error: "Incomplete DKIM signature headers." };
  }
  if (!signedHeaderNames.includes("from") || !signedHeaderNames.includes("to")) {
    return { ok: false, error: "DKIM signature does not cover From and To headers." };
  }

  // 1. Verify body hash (bh=) before trusting any amount in the body
  const [rawHeaderCanon, rawBodyCanon] = (tags["c"] || "simple/simple").toLowerCase().split("/");
  const headerCanon: "relaxed" | "simple" = rawHeaderCanon === "relaxed" ? "relaxed" : "simple";
  const bodyCanon: "relaxed" | "simple" = rawBodyCanon === "relaxed" ? "relaxed" : "simple";

  const canonBody = canonicalizeBody(rawBody, bodyCanon);
  const bodyDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonBody));
  const bhComputed = bytesToB64(new Uint8Array(bodyDigest));
  if (bhComputed !== bhExpected) {
    return { ok: false, error: "Email body failed DKIM integrity check (body hash mismatch)." };
  }

  // 2. Lookup DKIM public key via Cloudflare DoH
  const pubKeyB64 = await lookupDkimPublicKey(selector, domain);
  if (!pubKeyB64) return { ok: false, error: `DNS TXT lookup failed for ${selector}._domainkey.${domain}` };

  const pubKeyBytes = b64ToBytes(pubKeyB64);
  const sigBytes = b64ToBytes(sigB64);
  if (!pubKeyBytes || !sigBytes) {
    return { ok: false, error: "Invalid DKIM public key or signature encoding." };
  }

  // 3. Reconstruct canonical DKIM signing input (bottom-up header matching per RFC 6376 §5.4.2)
  const used = new Set<number>();
  const signingLines: string[] = [];
  for (const name of signedHeaderNames) {
    for (let i = headers.length - 1; i >= 0; i--) {
      if (!used.has(i) && headers[i].lowerName === name) {
        used.add(i);
        signingLines.push(canonicalizeHeader(headers[i].raw, headerCanon));
        break;
      }
    }
  }
  const dkimWithoutB = canonicalizeHeader(stripDkimBTag(dkimHeader.raw), headerCanon);
  const signingInput = signingLines.map((l) => l + "\r\n").join("") + dkimWithoutB;

  let sigValid = false;
  try {
    const cryptoKey = await crypto.subtle.importKey(
      "spki",
      pubKeyBytes,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    sigValid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      sigBytes,
      new TextEncoder().encode(signingInput)
    );
  } catch {
    return { ok: false, error: "DKIM cryptographic verification failed." };
  }

  if (!sigValid) {
    return { ok: false, error: "Invalid DKIM cryptographic signature — email may be altered." };
  }

  // 4. Verify To: email matches trader's stored email_hash in-memory
  const toHeader = headers.find((h) => h.lowerName === "to");
  const toVal = (toHeader?.value || "").replace(/\r?\n[ \t]+/g, " ");
  const toMatch = toVal.match(/<([^>]+)>|([^\s,<>]+@[^\s,<>]+)/);
  const toAddr = (toMatch?.[1] || toMatch?.[2] || "").trim().toLowerCase();
  if (!toAddr) return { ok: false, error: "Missing recipient (To:) header." };
  const toHash = await hashEmail(toAddr, env);
  if (toHash !== expectedEmailHash) {
    return { ok: false, error: "Email recipient does not match your registered walloftrade email." };
  }

  // 5. Decode MIME body, verify payout intent & parse USD/USDC/USDT amount (raw .eml dropped immediately)
  const decodedText = decodeEmailBody(headers, rawBody);
  const subjectVal = (headers.find((h) => h.lowerName === "subject")?.value || "").replace(/\r?\n[ \t]+/g, " ");
  const intentCheck = hasPayoutIntent(subjectVal, decodedText);
  if (!intentCheck.ok) {
    return { ok: false, error: intentCheck.error };
  }
  const amountCents = extractAmountCents(decodedText) ?? extractAmountCents(subjectVal);
  if (!amountCents) return { ok: false, error: "Could not detect a USD payout amount in this email." };

  const proofHash = "0x" + (await hashWithPepper(`dkim:${domain}:${selector}:${sigB64}`, env));
  // Use the UI chip only for generic payment rails (Riseworks / Wise); for direct firm domains, trust the DKIM-verified firm.
  const isPaymentRail = domain === "riseworks.io" || domain.endsWith(".riseworks.io") || domain === "wise.com" || domain.endsWith(".wise.com");
  const firmName = isPaymentRail ? sanitizeFirm(selectedFirm, matchedDkim.defaultFirm) : matchedDkim.defaultFirm;

  return {
    ok: true,
    firm: firmName,
    amountCents,
    tier: 1,
    label: "Signed Email Receipt",
    network: `DKIM · ${domain}`,
    proofHash,
    trail: [
      isPaymentRail
        ? `Payment rail domain verified (${domain}) · firm label selected by trader`
        : `Sender domain verified (${domain})`,
      "DKIM RSA-SHA256 signature & body hash verified via DNS",
      "Recipient matched registered email hash & payout intent checked",
      "Private email purged in-memory (0 B PII stored)",
    ],
  };
}

interface EvmReceipt {
  status?: string;
  from?: string;
  to?: string;
  logs?: Array<{ address?: string; data: string; topics: string[] }>;
}

async function fetchChainReceipt(
  chain: ChainConfig,
  txHash: string
): Promise<{ receipt?: EvmReceipt | null; reachable: boolean }> {
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "eth_getTransactionReceipt",
    params: [txHash],
  });

  let reachable = false;
  for (const rpcUrl of chain.rpcs) {
    try {
      const res = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body,
      });
      if (!res.ok) continue;
      const payload = (await res.json()) as { result?: EvmReceipt | null; error?: unknown };
      if (payload.error) continue;
      reachable = true;
      if (payload.result) return { receipt: payload.result, reachable: true };
    } catch {
      // try next RPC
    }
  }
  return { receipt: null, reachable };
}

/**
 * Tier 1: Verifies an Arbitrum One or Base official USDC/USDT payout tx AND confirms recipient wallet ownership.
 * Strictly requires official 6-decimal stablecoin contracts (no arbitrary ERC-20 fallback).
 * Never persists raw tx hash or raw wallet address (0 B PII / 0 B raw wallet data).
 */
export async function verifyOnChainTx(
  txInput: string,
  firm: string,
  expectedWalletHash: string | null,
  env: Env
): Promise<VerifyResult> {
  const clean = extractTxHash(txInput);
  if (!clean) {
    return { ok: false, error: "Paste a valid Arbitrum or Base transaction hash (0x...), Arbiscan, or Basescan link." };
  }

  if (!expectedWalletHash) {
    return {
      ok: false,
      error: "Verify your wallet ownership first (1 tap), or upload your Signed Email (.eml) for exchange withdrawals.",
    };
  }

  const order = detectPreferredChains(txInput);
  let foundChain: ChainConfig | null = null;
  let foundReceipt: EvmReceipt | null = null;
  let anyReachable = false;

  for (const chainKey of order) {
    const chain = CHAINS[chainKey];
    const { receipt, reachable } = await fetchChainReceipt(chain, clean);
    if (reachable) anyReachable = true;
    if (receipt) {
      foundChain = chain;
      foundReceipt = receipt;
      break;
    }
  }

  if (!anyReachable) {
    return { ok: false, error: "Arbitrum / Base RPC temporarily unavailable — please try again." };
  }
  if (!foundChain || !foundReceipt || foundReceipt.status !== "0x1") {
    return { ok: false, error: "Transaction not confirmed on Arbitrum One or Base." };
  }

  // Strictly match official verified 6-decimal stablecoins only (prevents fake ERC-20 spoofing)
  const stablecoinLogs = (foundReceipt.logs || []).filter(
    (l) =>
      l.topics?.[0]?.toLowerCase() === ERC20_TRANSFER_TOPIC &&
      l.topics?.length >= 3 &&
      l.data &&
      l.data !== "0x" &&
      l.address &&
      Boolean(foundChain.stablecoins[l.address.toLowerCase()])
  );

  let matchedUnits = 0n;
  let matchedToken = "USDC";
  let matchedFromAddress = "";
  let sawAnyStableTransfer = false;

  for (const log of stablecoinLogs) {
    let units = 0n;
    try {
      units = BigInt(log.data);
    } catch {
      continue;
    }
    if (units <= 0n) continue;
    sawAnyStableTransfer = true;

    const fromTopic = log.topics[1];
    const toTopic = log.topics[2];
    if (!toTopic || toTopic.length < 42) continue;
    const toAddress = `0x${toTopic.slice(-40).toLowerCase()}`;
    const toHash = await hashWallet(toAddress, env);

    if (toHash === expectedWalletHash && units > matchedUnits) {
      matchedUnits = units;
      matchedToken = foundChain.stablecoins[(log.address || "").toLowerCase()] || "USDC";
      matchedFromAddress = fromTopic && fromTopic.length >= 42 ? `0x${fromTopic.slice(-40).toLowerCase()}` : "";
    }
  }

  if (!sawAnyStableTransfer) {
    return { ok: false, error: `No verified USDC/USDT transfer found in this ${foundChain.name} transaction.` };
  }
  if (matchedUnits <= 0n) {
    return {
      ok: false,
      error: "This transaction was sent to a different wallet than your verified wallet (prevents claiming others' payouts).",
    };
  }

  const amountCents = Number(matchedUnits / 10000n);
  if (amountCents <= 0) return { ok: false, error: "Transfer amount is too small." };

  // Peppered anti-replay fingerprint — non-reversible back to block explorer
  const proofHash = "0x" + (await hashWithPepper(`${foundChain.key}:${clean}`, env));
  const knownSender = matchedFromAddress ? KNOWN_PAYOUT_SENDERS[matchedFromAddress] : undefined;

  return {
    ok: true,
    firm: sanitizeFirm(firm, "Prop Firm"),
    amountCents,
    tier: 1,
    label: knownSender ? "On-Chain Confirmed" : "On-Chain · Self-Reported Source",
    network: foundChain.name,
    tokenSymbol: matchedToken,
    proofHash,
    trail: [
      `${foundChain.name} transaction confirmed on-chain (${matchedToken})`,
      "Recipient matched signed wallet ownership hash",
      knownSender
        ? `Sender matched verified payout treasury (${knownSender})`
        : "Sender wallet not on treasury allowlist (firm label self-reported)",
      "Raw tx hash & wallet purged (0 B PII stored)",
    ],
  };
}
