locals {
  optional_plain_env = {
    for k, v in {
      OTLP_ENDPOINT        = var.otlp_endpoint
      GCP_PROJECT_ID       = var.gcp_project_id
      FIRESTORE_COLLECTION = var.gcp_project_id != "" ? var.firestore_collection : ""
    } : k => { type = "plain_text", value = v } if v != ""
  }

  optional_secret_env = {
    for k, v in {
      OTLP_AUTH_HEADER         = var.otlp_auth_header
      GCP_SERVICE_ACCOUNT_JSON = var.gcp_service_account_json
    } : k => { type = "secret_text", value = v } if v != ""
  }

  # Preview deployments must never mutate production STATE_KV unless an isolated
  # preview KV namespace ID is explicitly supplied.
  preview_kv_namespaces = var.preview_state_kv_namespace_id != "" ? {
    STATE_KV = {
      namespace_id = var.preview_state_kv_namespace_id
    }
  } : null
}

# 1. Cloudflare Pages Project (Direct Upload via GitHub Actions Wrangler)
# Note: STATE_KV (0trust-dev-state-kv) is owned exclusively by
# managed-infrastructure/stacks/global/cloudflare/platform (prevent_destroy = true)
# and consumed here via var.state_kv_namespace_id.
resource "cloudflare_pages_project" "portfolio" {
  account_id        = var.cloudflare_account_id
  name              = var.pages_project_name
  production_branch = "main"

  build_config = {
    build_command   = "npm run build"
    destination_dir = "dist"
  }

  deployment_configs = {
    production = {
      kv_namespaces = {
        STATE_KV = {
          namespace_id = var.state_kv_namespace_id
        }
      }
      env_vars = merge(
        {
          ENVIRONMENT = {
            type  = "plain_text"
            value = "production"
          }
          RESET_WEBHOOK_SECRET = {
            type  = "secret_text"
            value = var.reset_webhook_secret
          }
        },
        local.optional_plain_env,
        local.optional_secret_env
      )
    }
    preview = {
      kv_namespaces = local.preview_kv_namespaces
      env_vars = {
        ENVIRONMENT = {
          type  = "plain_text"
          value = "preview"
        }
      }
    }
  }
}

# 2. Custom Domains Attached to Cloudflare Pages
resource "cloudflare_pages_domain" "apex" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = var.domain_name
}

resource "cloudflare_pages_domain" "www" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = "www.${var.domain_name}"
}

resource "cloudflare_pages_domain" "new" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = "new.${var.domain_name}"
}

# 3. Proxied DNS Records on 0trust.dev Zone (Zone owned by managed-infrastructure)
resource "cloudflare_dns_record" "apex" {
  zone_id = var.cloudflare_zone_id
  name    = "@"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "0trust.dev apex origin (Cloudflare Pages)"
}

resource "cloudflare_dns_record" "www" {
  zone_id = var.cloudflare_zone_id
  name    = "www"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "www.0trust.dev origin (Cloudflare Pages)"
}

resource "cloudflare_dns_record" "new" {
  zone_id = var.cloudflare_zone_id
  name    = "new"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "new.0trust.dev public Executive Architecture Story (Cloudflare Pages)"
}

resource "cloudflare_dns_record" "lab" {
  zone_id = var.cloudflare_zone_id
  name    = "lab"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "lab.0trust.dev proxied origin for 0trust-lab-router Worker (lab.0trust.dev/*)"
}

resource "cloudflare_dns_record" "old_lab" {
  zone_id = var.cloudflare_zone_id
  name    = "old-lab"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "old-lab.0trust.dev proxied origin for 0trust-lab-router Worker (old-lab.0trust.dev/*)"
}

resource "cloudflare_dns_record" "new_lab" {
  zone_id = var.cloudflare_zone_id
  name    = "new-lab"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "new-lab.0trust.dev proxied origin for 0trust-lab-router Worker (new-lab.0trust.dev/*)"
}
