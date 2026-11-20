variable "cloudflare_account_id" {
  type        = string
  description = "Cloudflare Account ID (from managed-infrastructure/stacks/global/cloudflare/platform)."
}

variable "cloudflare_zone_id" {
  type        = string
  description = "Cloudflare Zone ID for 0trust.dev (from managed-infrastructure outputs)."
}

variable "domain_name" {
  type        = string
  default     = "0trust.dev"
  description = "Apex domain name for the portfolio."
}

variable "pages_project_name" {
  type        = string
  default     = "0trust-dev"
  description = "Cloudflare Pages project name (serves at <name>.pages.dev)."
}

variable "reset_webhook_secret" {
  type        = string
  sensitive   = true
  description = "Shared secret for POST /api/admin/reset triggered by Sunday 00:00 UTC weekly cron."
}

variable "entra_ext_tenant_id" {
  type        = string
  default     = ""
  description = "Optional: Entra External ID Tenant ID (from managed-infrastructure/stacks/showcase/entra-external-lab1)."
}

variable "entra_ext_client_id" {
  type        = string
  default     = ""
  description = "Optional: Entra External ID App Client ID."
}

variable "entra_ext_client_secret" {
  type        = string
  sensitive   = true
  default     = ""
  description = "Optional: Entra External ID App Client Secret."
}

variable "entra_ext_authority" {
  type        = string
  default     = ""
  description = "Optional: Entra External ID CIAM authority URL (https://<subdomain>.ciamlogin.com/<tenant_id>/v2.0)."
}

variable "privileged_group_id" {
  type        = string
  default     = ""
  description = "Optional: Entra security group Object ID for 15m JIT elevation."
}

variable "pam_api_url" {
  type        = string
  default     = ""
  description = "Optional: iam-demo pam-api base URL on Vercel."
}

variable "pam_api_token" {
  type        = string
  sensitive   = true
  default     = ""
  description = "Optional: Bearer token for iam-demo pam-api."
}

variable "otlp_endpoint" {
  type        = string
  default     = ""
  description = "Optional: OTLP/HTTP trace endpoint (Grafana Cloud / New Relic) for _middleware.ts."
}

variable "otlp_auth_header" {
  type        = string
  sensitive   = true
  default     = ""
  description = "Optional: Authorization header for OTLP/HTTP endpoint."
}
