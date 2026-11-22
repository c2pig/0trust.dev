# Lab 7 Architecture: Data Classification, Masking & BYOK Crypto-Shredding (`/data-byok`)

> **Zoom Level:** 2.5 (Lab Assembly + Cryptographic Boundary Mapping)  
> **Parent Overview:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Architecture Diagram:** [`docs/diagrams/data_byok_architecture.svg`](../diagrams/data_byok_architecture.svg)

---

## 1. End-to-End Lab Architecture

```mermaid
flowchart TB
    User["DPO / Visitor (0trust.dev Lab 7 UI)"]

    subgraph S1 ["Step 1: Edge DLP Classification & Tokenization"]
        DLP_Secret["Secret Scanner (DLP-003 -> HTTP 403 BLOCK)"]
        DLP_PII["PII / PCI Classifier (DLP-001 PAN, DLP-002 SSN, DLP-004 NRIC/MyKad)"]
        Tokenizer["Deterministic SHA-256 Edge Tokenizer (tok_<type>_<8hex>)"]
        DLP_Secret --> DLP_PII --> Tokenizer
    end

    subgraph S2 ["Step 2: WebCrypto Envelope Encryption (DEK + KEK)"]
        DEK["Ephemeral AES-GCM-256 DEK + 96-bit CSPRNG IV"]
        AAD["AAD Binding (tenant_id|record_id|key_version)"]
        KEK["Non-Extractable Tenant KEK (AES-KW-256, extractable: false)"]
        Envelope["Encrypted Envelope (iv_b64, wrapped_dek_b64, ciphertext_b64)"]
        DEK --> AAD --> KEK --> Envelope
    end

    subgraph S3 ["Step 3: Tenant BYOK Revocation & Crypto-Shredding"]
        Revoke["Revoke Tenant Key (Destroy KEK in Keystore)"]
        ShredCheck["Decrypt / Unwrap Verification"]
        FailClosed["CRYPTO_SHREDDED_KEY_REVOKED (Permanent Unreadability)"]
        Revoke --> ShredCheck --> FailClosed
    end

    User --> DLP_Secret
    Tokenizer --> DEK
    Envelope --> Revoke
```

---

## 2. Distributed Repo & Module Ownership

| Lab Stage | Plain-English Purpose | Owning File / Source |
| :--- | :--- | :--- |
| **Step 1: Edge DLP & Tokenization** | Classify PII/PCI/secrets at the edge; block raw secrets (`DLP-003`) and tokenize PII/PCI | `src/contracts/dataByokContract.ts`, `src/engine/dataByokEngine.ts` (aligned with `agent-governance/policies/dlp-classification.json`) |
| **Step 2: WebCrypto Envelope** | Encrypt tokenized records with ephemeral `AES-GCM` DEK wrapped by non-extractable `AES-KW` KEK | `src/engine/dataByokEngine.ts` (`crypto.subtle`) |
| **Step 3: BYOK Crypto-Shredding** | Destroy Tenant KEK to render all wrapped DEKs & ciphertexts permanently unreadable | `src/engine/dataByokEngine.ts`, `src/pages/DataByokPage.tsx` |

---

## 3. Security Invariants Enforced

1. **Fail-Closed Secret Blocking (`DLP-003`)**: Any payload containing raw API keys, bearer tokens, or AWS `AKIA...` credentials is blocked at the Edge DLP gate (`HTTP 403`) and never tokenized, stored, or forwarded.
2. **Non-Extractable Tenant KEK**: Tenant KEKs are generated via `crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey'])` with `extractable: false`.
3. **AAD & Integrity Binding**: Every `AES-GCM` ciphertext is authenticated against `${tenant_id}|${record_id}|${key_version}` AAD; any tampering triggers `INTEGRITY_CHECK_FAILED`.
4. **Irreversible Crypto-Shredding**: Revoking the Tenant KEK deletes the key handle from memory; subsequent unwrap/decrypt attempts fail closed with `CRYPTO_SHREDDED_KEY_REVOKED`, and foreign tenant KEKs fail with `TENANT_KEY_MISMATCH`.
5. **End-to-End Traceability**: Every DLP scan, encryption, revocation, and negative test emits a `DataByokAuditEvent` joined by `correlation_id` and W3C `traceparent`.
