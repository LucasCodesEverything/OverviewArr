# Switches the generated app target (only) to manual Apple Distribution signing for
# Release, so CocoaPods targets keep building unsigned. Run after `expo prebuild`.
# Env: TEAM_ID, APP_PROFILE_NAME
require 'xcodeproj'

path = Dir['ios/*.xcodeproj'].first or abort('No ios/*.xcodeproj; run expo prebuild first')
project = Xcodeproj::Project.open(path)
apps = project.targets.select { |t| t.product_type == 'com.apple.product-type.application' }
abort('No application target found') if apps.empty?

apps.each do |target|
  target.build_configurations.select { |c| c.name == 'Release' }.each do |config|
    s = config.build_settings
    s['CODE_SIGN_STYLE'] = 'Manual'
    s['DEVELOPMENT_TEAM'] = ENV.fetch('TEAM_ID')
    s['CODE_SIGN_IDENTITY'] = 'Apple Distribution'
    s['CODE_SIGN_IDENTITY[sdk=iphoneos*]'] = 'Apple Distribution'
    s['PROVISIONING_PROFILE_SPECIFIER'] = ENV.fetch('APP_PROFILE_NAME')
    s['TARGETED_DEVICE_FAMILY'] = '1'
    puts "#{target.name}: manual signing with '#{ENV['APP_PROFILE_NAME']}'"
  end
end
project.save
