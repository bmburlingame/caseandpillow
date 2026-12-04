locals {
  has_custom_domain = var.custom_domain_name != ""
  app_url           = local.has_custom_domain ? "https://${var.custom_domain_name}" : "https://${aws_cloudfront_distribution.web.domain_name}"
}

# -----------------------------------------------------------------------------
# Application Load Balancer (Origin restricted strictly to CloudFront)
# -----------------------------------------------------------------------------
resource "aws_lb" "web" {
  name                       = "${local.name_prefix}-alb"
  internal                   = false
  load_balancer_type         = "application"
  security_groups            = [aws_security_group.alb.id]
  subnets                    = aws_subnet.public[*].id
  drop_invalid_header_fields = true

  tags = {
    Name = "${local.name_prefix}-alb"
  }
}

resource "aws_lb_target_group" "web" {
  name                 = "${local.name_prefix}-web-tg"
  port                 = var.container_port
  protocol             = "HTTP"
  vpc_id               = aws_vpc.main.id
  target_type          = "ip"
  deregistration_delay = 30

  health_check {
    enabled             = true
    path                = "/api/health"
    protocol            = "HTTP"
    matcher             = "200"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }

  tags = {
    Name = "${local.name_prefix}-web-tg"
  }
}

# Default listener action returns 403 Forbidden to any request that bypasses
# CloudFront or lacks the matching X-Origin-Verify shared secret header.
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.web.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "fixed-response"

    fixed_response {
      content_type = "text/plain"
      message_body = "Forbidden: direct origin access is not permitted."
      status_code  = "403"
    }
  }
}

resource "aws_lb_listener_rule" "allow_cloudfront" {
  listener_arn = aws_lb_listener.http.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.web.arn
  }

  condition {
    http_header {
      http_header_name = "X-Origin-Verify"
      values           = [random_password.cloudfront_origin_verify.result]
    }
  }
}

# -----------------------------------------------------------------------------
# CloudFront Policies (Dynamic SSR/API no-cache + Immutable Static Assets)
# -----------------------------------------------------------------------------
resource "aws_cloudfront_cache_policy" "dynamic_no_cache" {
  name        = "${local.name_prefix}-dynamic-no-cache"
  comment     = "Disable caching for Next.js SSR pages, admin routes, and /api/*"
  min_ttl     = 0
  default_ttl = 0
  max_ttl     = 0

  parameters_in_cache_key_and_forwarded_to_origin {
    enable_accept_encoding_gzip   = false
    enable_accept_encoding_brotli = false

    cookies_config {
      cookie_behavior = "none"
    }

    headers_config {
      header_behavior = "none"
    }

    query_strings_config {
      query_string_behavior = "none"
    }
  }
}

resource "aws_cloudfront_origin_request_policy" "dynamic_origin" {
  name    = "${local.name_prefix}-dynamic-origin"
  comment = "Forward all viewer cookies, query strings, and headers for Next.js SSR and /api/*"

  cookies_config {
    cookie_behavior = "all"
  }

  headers_config {
    header_behavior = "allViewer"
  }

  query_strings_config {
    query_string_behavior = "all"
  }
}

resource "aws_cloudfront_cache_policy" "static_assets" {
  name        = "${local.name_prefix}-static-assets"
  comment     = "Cache immutable Next.js static bundles and product images at edge"
  min_ttl     = 0
  default_ttl = 86400
  max_ttl     = 31536000

  parameters_in_cache_key_and_forwarded_to_origin {
    enable_accept_encoding_gzip   = true
    enable_accept_encoding_brotli = true

    cookies_config {
      cookie_behavior = "none"
    }

    headers_config {
      header_behavior = "none"
    }

    query_strings_config {
      query_string_behavior = "none"
    }
  }
}

resource "aws_cloudfront_response_headers_policy" "security_headers" {
  name    = "${local.name_prefix}-security-headers"
  comment = "Baseline HTTPS security headers (follows Tempo CloudFront convention)"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      override                   = true
    }

    content_type_options {
      override = true
    }

    frame_options {
      frame_option = "DENY"
      override     = true
    }

    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
  }
}

# -----------------------------------------------------------------------------
# CloudFront Distribution (Public HTTPS on *.cloudfront.net or custom domain)
# -----------------------------------------------------------------------------
resource "aws_cloudfront_distribution" "web" {
  enabled         = true
  is_ipv6_enabled = true
  comment         = "Case And Pillow (${var.environment}) storefront and admin"
  http_version    = "http2and3"
  price_class     = var.cloudfront_price_class
  aliases         = local.has_custom_domain ? [var.custom_domain_name] : []

  origin {
    domain_name = aws_lb.web.dns_name
    origin_id   = "alb-web"

    custom_header {
      name  = "X-Origin-Verify"
      value = random_password.cloudfront_origin_verify.result
    }

    custom_origin_config {
      http_port                = 80
      https_port               = 443
      origin_protocol_policy   = "http-only"
      origin_ssl_protocols     = ["TLSv1.2"]
      origin_read_timeout      = 60
      origin_keepalive_timeout = 60
    }
  }

  # Immutable hashed Next.js client bundles
  ordered_cache_behavior {
    path_pattern               = "/_next/static/*"
    target_origin_id           = "alb-web"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = aws_cloudfront_cache_policy.static_assets.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
  }

  # Static product photography & brand imagery under public/images/
  ordered_cache_behavior {
    path_pattern               = "/images/*"
    target_origin_id           = "alb-web"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = aws_cloudfront_cache_policy.static_assets.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
  }

  # Dynamic API endpoints (cart, checkout, orders, admin, health) — never cached
  ordered_cache_behavior {
    path_pattern               = "/api/*"
    target_origin_id           = "alb-web"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    allowed_methods            = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = aws_cloudfront_cache_policy.dynamic_no_cache.id
    origin_request_policy_id   = aws_cloudfront_origin_request_policy.dynamic_origin.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
  }

  # Default behavior: Next.js SSR pages & admin dashboard — never cached, full session/cookie pass-through
  default_cache_behavior {
    target_origin_id           = "alb-web"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    allowed_methods            = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = aws_cloudfront_cache_policy.dynamic_no_cache.id
    origin_request_policy_id   = aws_cloudfront_origin_request_policy.dynamic_origin.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = !local.has_custom_domain
    acm_certificate_arn            = local.has_custom_domain ? var.acm_certificate_arn : null
    ssl_support_method             = local.has_custom_domain ? "sni-only" : null
    minimum_protocol_version       = local.has_custom_domain ? "TLSv1.2_2021" : "TLSv1"
  }

  lifecycle {
    precondition {
      condition     = !local.has_custom_domain || var.acm_certificate_arn != ""
      error_message = "acm_certificate_arn (in us-east-1) must be provided when custom_domain_name is set."
    }
  }

  tags = {
    Name = "${local.name_prefix}-cf"
  }
}
