# 0trust.dev Application Infrastructure (Cloudflare Pages + DNS)

This Terraform stack provisions the **Layer 1 (Application)** resources for `0trust.dev` on top of the **Layer 0 (Platform)** zone and shared `STATE_KV` namespace managed in [`managed-infrastructure`](https://github.com/c2pig/managed-infrastructure/blob/main/stacks/global/cloudflare/platform/main.tf).

## Remote State Backend (GCS)
- **Bucket**: `gs://0trust-dev-tfstate`
- **Prefix**: `hub/0trust-dev`
- **CI Authentication**: Keyless GitHub Actions OIDC via GCP Workload Identity Federation (`sa-tf-0trust-dev`), scoped via CEL IAM Condition strictly to `hub/0trust-dev/*`.
- **Full Runbook**: See [`managed-infrastructure/docs/state-backends.md`](https://github.com/c2pig/managed-infrastructure/blob/main/docs/state-backends.md).

## Resources Provisioned
1. **`cloudflare_pages_project.portfolio`**: Cloudflare Pages project (`0trust-dev`) configured for Direct Upload from GitHub Actions (`cloudflare/wrangler-action`). Consumes the shared `STATE_KV` namespace via `var.state_kv_namespace_id` (owned exclusively by `managed-infrastructure/stacks/global/cloudflare/platform` with `prevent_destroy = true`). Preview deployments do **not** bind production `STATE_KV` unless `preview_state_kv_namespace_id` is explicitly provided.
2. **`cloudflare_pages_domain.apex` & `.www`**: Attaches `0trust.dev` and `www.0trust.dev` to the Pages project.
3. **`cloudflare_dns_record.apex`, `.www`, & `.lab`**: Proxied CNAME records pointing to `0trust-dev.pages.dev` (`lab.0trust.dev` routes through the `0trust-lab-router` Worker).

## Quickstart
```bash
export CLOUDFLARE_API_TOKEN="your-api-token"
gcloud auth application-default login
cp terraform.tfvars.example terraform.tfvars
# Populate cloudflare_account_id, cloudflare_zone_id, state_kv_namespace_id,
# and reset_webhook_secret (or pass via TF_VAR_* environment variables)

terraform init
terraform plan
terraform apply
```

## Operator Runbook: State Migration & KV Single-Owner Cutover

If you previously applied this stack when `cloudflare_workers_kv_namespace.state` was declared here or when state lived locally / under the legacy `hub` prefix:

```bash
cd infra/terraform

# 1. Authenticate to GCP for GCS backend access
gcloud auth application-default login

# 2. Migrate existing state into gs://0trust-dev-tfstate (prefix: hub/0trust-dev)
terraform init -migrate-state

# 3. Detach the duplicate KV namespace from hub state WITHOUT destroying it
#    (single-owner lifecycle stays in managed-infrastructure/stacks/global/cloudflare/platform)
terraform state rm cloudflare_workers_kv_namespace.state

# 4. Verify zero unintended destroys before applying
terraform plan
```

## Required GitHub Repository Secrets
Configure these secrets in `c2pig/0trust.dev` -> **Settings -> Secrets and variables -> Actions**:
- `CLOUDFLARE_API_TOKEN`: API token with `Cloudflare Pages: Edit` and `Zone: DNS: Edit`.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare Account ID (from `managed-infrastructure`).
- `CLOUDFLARE_ZONE_ID`: Cloudflare Zone ID for `0trust.dev` (from `managed-infrastructure`).
- `STATE_KV_NAMESPACE_ID`: Shared `0trust-dev-state-kv` Namespace ID (from `managed-infrastructure/stacks/global/cloudflare/platform` outputs).
- `RESET_WEBHOOK_SECRET`: Shared secret matching `reset_webhook_secret` so the Sunday `00:00 UTC` cron can invoke `POST https://0trust.dev/api/admin/reset`.
- `GCP_WIF_PROVIDER`: Full GCP Workload Identity Provider resource name for keyless OIDC authentication to `gs://0trust-dev-tfstate`.
- `GCP_HUB_TF_DEPLOYER_SA`: Dedicated hub Terraform deployer service account email (`sa-tf-0trust-dev@...`).
- Optional telemetry secrets: `OTLP_ENDPOINT`, `OTLP_AUTH_HEADER`.
- Repository variables (not secrets) for the weekly reset's keyless Firestore write: `GCP_RESET_SA` (the `sa-reset-0trust-dev` email) and `GCP_PROJECT_ID`. No static GCP key is used anywhere in this repo.
