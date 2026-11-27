output "pages_project_name" {
  description = "Cloudflare Pages project name used by wrangler-action in CI."
  value       = cloudflare_pages_project.portfolio.name
}

output "pages_subdomain" {
  description = "Default Cloudflare Pages subdomain."
  value       = "${cloudflare_pages_project.portfolio.name}.pages.dev"
}

output "kv_namespace_id" {
  description = "Workers KV Namespace ID bound to production STATE_KV (owned by managed-infrastructure/stacks/global/cloudflare/platform)."
  value       = var.state_kv_namespace_id
}

output "custom_domains" {
  description = "Custom domains attached to the Pages project."
  value = [
    cloudflare_pages_domain.apex.name,
    cloudflare_pages_domain.www.name
  ]
}
