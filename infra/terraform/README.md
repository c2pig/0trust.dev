# 0trust.dev Application Infrastructure (Cloudflare Pages + KV + DNS)

This Terraform stack provisions the **Layer 1 (Application)** resources for `0trust.dev` on top of the **Layer 0 (Platform)** zone managed in [`managed-infrastructure`](https://github.com/c2pig/managed-infrastructure/blob/main/design/cloudflare.md).

## Resources Provisioned
1. **`cloudflare_workers_kv_namespace.state`**: Free-tier KV store bound as `STATE_KV` for session-isolated playground state and weekly canonical resets.
2. **`cloudflare_pages_project.portfolio`**: Cloudflare Pages project (`0trust-dev`) configured for Direct Upload from GitHub Actions (`cloudflare/wrangler-action`).
3. **`cloudflare_pages_domain.apex` & `.www`**: Attaches `0trust.dev` and `www.0trust.dev` to the Pages project.
4. **`cloudflare_dns_record.apex` & `.www`**: Proxied CNAME records pointing to `0trust-dev.pages.dev`.

## Quickstart
```bash
export CLOUDFLARE_API_TOKEN="your-api-token"
cp terraform.tfvars.example terraform.tfvars
# Update reset_webhook_secret in terraform.tfvars (or export TF_VAR_reset_webhook_secret)

terraform init
terraform plan
terraform apply
```

## Required GitHub Repository Secrets
After `terraform apply`, add these secrets in `c2pig/0trust.dev` -> **Settings -> Secrets and variables -> Actions**:
- `CLOUDFLARE_API_TOKEN`: API token with `Cloudflare Pages: Edit`.
- `CLOUDFLARE_ACCOUNT_ID`: Your Cloudflare Account ID (from `managed-infrastructure`).
- `CLOUDFLARE_ZONE_ID`: Your Cloudflare Zone ID for `0trust.dev`.
- `RESET_WEBHOOK_SECRET`: Matches `reset_webhook_secret` in Terraform so the Sunday `00:00 UTC` cron can invoke `POST https://0trust.dev/api/admin/reset`.
