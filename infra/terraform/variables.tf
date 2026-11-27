variable "cloudflare_account_id" {
  type        = string
  description = "Cloudflare Account ID (from managed-infrastructure/stacks/global/cloudflare/platform)."
}

variable "cloudflare_zone_id" {
  type        = string
  description = "Cloudflare Zone ID for 0trust.dev (from managed-infrastructure outputs)."
}

variable "state_kv_namespace_id" {
  type        = string
  description = "Shared Cloudflare Workers KV Namespace ID for STATE_KV (provisioned and owned exclusively by managed-infrastructure/stacks/global/cloudflare/platform)."
}

variable "preview_state_kv_namespace_id" {
  type        = string
  default     = ""
  description = "Optional isolated Cloudflare Workers KV Namespace ID bound to STATE_KV in preview deployments. Empty by default so previews never mutate production STATE_KV."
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

variable "gcp_project_id" {
  type        = string
  default     = ""
  description = "Optional GCP project ID for Firestore Native state persistence."
}

variable "gcp_service_account_json" {
  type        = string
  sensitive   = true
  default     = ""
  description = "Optional GCP service account JSON key for Firestore REST access. Set via TF_VAR_gcp_service_account_json."
}

variable "firestore_collection" {
  type        = string
  default     = "kv_state"
  description = "Firestore Native collection name for hub state persistence."
}
