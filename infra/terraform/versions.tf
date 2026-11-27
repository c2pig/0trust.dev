terraform {
  required_version = ">= 1.9.0"

  backend "gcs" {
    bucket = "0trust-dev-tfstate"
    prefix = "hub/0trust-dev"
  }

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

provider "cloudflare" {
  # Uses CLOUDFLARE_API_TOKEN from environment
}
