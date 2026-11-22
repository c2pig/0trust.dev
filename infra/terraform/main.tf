# 1. Edge Key-Value Store for Session-Isolated & Canonical Playground State
resource "cloudflare_workers_kv_namespace" "state" {
  account_id = var.cloudflare_account_id
  title      = "${var.pages_project_name}-state-kv"
}

locals {
  optional_plain_env = {
    for k, v in {
      ENTRA_EXT_TENANT_ID = var.entra_ext_tenant_id
      ENTRA_EXT_CLIENT_ID = var.entra_ext_client_id
      ENTRA_EXT_AUTHORITY = var.entra_ext_authority
      PRIVILEGED_GROUP_ID = var.privileged_group_id
      PAM_API_URL         = var.pam_api_url
      OTLP_ENDPOINT       = var.otlp_endpoint
    } : k => { type = "plain_text", value = v } if v != ""
  }

  optional_secret_env = {
    for k, v in {
      ENTRA_EXT_CLIENT_SECRET = var.entra_ext_client_secret
      PAM_API_TOKEN           = var.pam_api_token
      OTLP_AUTH_HEADER        = var.otlp_auth_header
    } : k => { type = "secret_text", value = v } if v != ""
  }
}

# 2. Cloudflare Pages Project (Direct Upload via GitHub Actions Wrangler)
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
          namespace_id = cloudflare_workers_kv_namespace.state.id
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
      kv_namespaces = {
        STATE_KV = {
          namespace_id = cloudflare_workers_kv_namespace.state.id
        }
      }
      env_vars = {
        ENVIRONMENT = {
          type  = "plain_text"
          value = "preview"
        }
      }
    }
  }
}

# 3. Custom Domains Attached to Cloudflare Pages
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

resource "cloudflare_pages_domain" "lab" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = "lab.${var.domain_name}"
}

# 4. Proxied DNS Records on 0trust.dev Zone (Zone owned by managed-infrastructure)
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

resource "cloudflare_dns_record" "lab" {
  zone_id = var.cloudflare_zone_id
  name    = "lab"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "lab.0trust.dev interactive labs origin (Cloudflare Pages)"
}
