Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :self
    policy.img_src     :self, :data, :blob
    policy.script_src  :self
    policy.object_src  :none
    policy.base_uri    :self
    policy.frame_ancestors :self
  end

  # O importmap é um script inline e precisa de nonce.
  config.content_security_policy_nonce_generator = ->(_request) { SecureRandom.base64(16) }
  config.content_security_policy_nonce_directives = %w[script-src]
end
