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

variable "otlp_endpoint" {
  type        = string
  default     = "https://otlp-gateway-prod-ap-southeast-1.grafana.net/otlp"
  description = "OTLP/HTTP base endpoint for Grafana Cloud (traces + logs) exported by functions/api/_middleware.ts."
}

variable "otlp_auth_header" {
  type        = string
  sensitive   = true
  default     = ""
  description = "Authorization header for OTLP/HTTP endpoint in format 'Basic <base64(instanceId:glc_token)>'. Set via TF_VAR_otlp_auth_header; never commit real credentials."
}
