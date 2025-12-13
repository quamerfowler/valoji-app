import React, { useState, useEffect } from "react";
import { View, Text, Image, TextInput, Pressable, Linking, ActivityIndicator } from "react-native";

export interface WaitlistPageTemplateProps {
  // Core fields
  title: string;
  headline: string;
  subheadline?: string;
  buttonLabel: string;
  buttonColor: string;
  // Branding
  logoUrl?: string;
  showLogo?: boolean;
  // Bottom promo
  bottomPromoImageUrl?: string;
  showBottomImage?: boolean;
  // Social
  socialHandle?: string;
  socialLinkUrl?: string;
  // Form toggles
  collectName?: boolean;
  collectPhone?: boolean;
  // Preview mode (non-interactive)
  isPreview?: boolean;
  // Scale for embedded preview
  scale?: "full" | "embedded";
  // Form submission callback (for interactive mode)
  onSubmit?: (data: { email: string; name?: string; phone?: string }) => Promise<void>;
  // Loading state for submit
  isSubmitting?: boolean;
  // Error message
  error?: string | null;
}

export default function WaitlistPageTemplate({
  title,
  headline,
  subheadline,
  buttonLabel,
  buttonColor,
  logoUrl,
  showLogo = true,
  bottomPromoImageUrl,
  showBottomImage = false,
  socialHandle,
  socialLinkUrl,
  collectName = false,
  collectPhone = false,
  isPreview = true,
  scale = "full",
  onSubmit,
  isSubmitting = false,
  error,
}: WaitlistPageTemplateProps) {
  const isEmbedded = scale === "embedded";

  // Brand color for links
  const brandColor = buttonColor || "#6D4AFF";

  // Form state (only used when not in preview mode)
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  // Track promo image aspect ratio for proper sizing
  const [promoImageAspectRatio, setPromoImageAspectRatio] = useState<number | null>(null);

  useEffect(() => {
    if (showBottomImage && bottomPromoImageUrl) {
      Image.getSize(
        bottomPromoImageUrl,
        (width, height) => {
          if (width > 0 && height > 0) {
            setPromoImageAspectRatio(width / height);
          }
        },
        () => {
          // On error, fallback to 16:9
          setPromoImageAspectRatio(16 / 9);
        }
      );
    }
  }, [bottomPromoImageUrl, showBottomImage]);

  const handleSocialPress = () => {
    if (socialLinkUrl && !isPreview) {
      Linking.openURL(socialLinkUrl).catch(() => {
        // Silently fail if URL cannot be opened
      });
    }
  };

  const handleFormSubmit = async () => {
    if (onSubmit && !isSubmitting) {
      await onSubmit({
        email: email.trim(),
        name: collectName ? name.trim() : undefined,
        phone: collectPhone ? phone.trim() : undefined,
      });
    }
  };

  return (
    <View
      className="bg-white"
      style={{
        paddingHorizontal: isEmbedded ? 16 : 20,
        paddingTop: isEmbedded ? 20 : 28,
        paddingBottom: isEmbedded ? 24 : 80,
        maxWidth: 820,
        alignSelf: "center",
        width: "100%",
      }}
    >
      {/* Brand Header - Logo + Title */}
      <View
        className="flex-row items-center justify-center mb-2"
        style={{ gap: 12 }}
      >
        {showLogo && logoUrl ? (
          <Image
            source={{ uri: logoUrl }}
            style={{
              width: isEmbedded ? 32 : 40,
              height: isEmbedded ? 32 : 40,
              borderRadius: 8,
            }}
            resizeMode="contain"
          />
        ) : null}
        <Text
          className="font-bold text-neutral-900"
          style={{
            fontSize: isEmbedded ? 15 : 18,
            letterSpacing: -0.2,
          }}
        >
          {title || "Product Name"}
        </Text>
      </View>

      {/* Headline */}
      <Text
        className="text-center font-extrabold text-neutral-900"
        style={{
          fontSize: isEmbedded ? 20 : 28,
          lineHeight: isEmbedded ? 26 : 34,
          letterSpacing: -0.5,
          marginTop: isEmbedded ? 14 : 22,
          marginBottom: isEmbedded ? 6 : 10,
        }}
      >
        {headline || "Your headline here"}
      </Text>

      {/* Subheadline */}
      {subheadline ? (
        <Text
          className="text-center text-neutral-500 font-medium"
          style={{
            fontSize: isEmbedded ? 13 : 16,
            lineHeight: isEmbedded ? 18 : 24,
            maxWidth: 460,
            alignSelf: "center",
            marginBottom: isEmbedded ? 14 : 22,
          }}
        >
          {subheadline}
        </Text>
      ) : (
        <View style={{ height: isEmbedded ? 8 : 12 }} />
      )}

      {/* Form Card */}
      <View
        style={{
          maxWidth: 660,
          alignSelf: "center",
          width: "100%",
          gap: isEmbedded ? 10 : 12,
        }}
      >
        {/* Name Field */}
        {collectName && (
          <View
            className="border border-neutral-200 bg-white"
            style={{
              height: isEmbedded ? 44 : 56,
              borderRadius: 14,
              justifyContent: "center",
              paddingHorizontal: 16,
            }}
          >
            {isPreview ? (
              <Text
                className="text-neutral-400"
                style={{ fontSize: isEmbedded ? 14 : 16 }}
              >
                Name
              </Text>
            ) : (
              <TextInput
                placeholder="Name"
                placeholderTextColor="#9CA3AF"
                value={name}
                onChangeText={setName}
                editable={!isSubmitting}
                style={{
                  fontSize: isEmbedded ? 14 : 16,
                  color: "#0B0F19",
                }}
              />
            )}
          </View>
        )}

        {/* Email Field - Always shown */}
        <View
          className="border border-neutral-200 bg-white"
          style={{
            height: isEmbedded ? 44 : 56,
            borderRadius: 14,
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          {isPreview ? (
            <Text
              className="text-neutral-400"
              style={{ fontSize: isEmbedded ? 14 : 16 }}
            >
              Enter your email
            </Text>
          ) : (
            <TextInput
              placeholder="Enter your email"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!isSubmitting}
              style={{
                fontSize: isEmbedded ? 14 : 16,
                color: "#0B0F19",
              }}
            />
          )}
        </View>

        {/* Phone Field */}
        {collectPhone && (
          <View
            className="border border-neutral-200 bg-white"
            style={{
              height: isEmbedded ? 44 : 56,
              borderRadius: 14,
              justifyContent: "center",
              paddingHorizontal: 16,
            }}
          >
            {isPreview ? (
              <Text
                className="text-neutral-400"
                style={{ fontSize: isEmbedded ? 14 : 16 }}
              >
                Phone number
              </Text>
            ) : (
              <TextInput
                placeholder="Phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                editable={!isSubmitting}
                style={{
                  fontSize: isEmbedded ? 14 : 16,
                  color: "#0B0F19",
                }}
              />
            )}
          </View>
        )}

        {/* Error Message */}
        {error && (
          <Text
            className="text-red-500 text-center"
            style={{ fontSize: isEmbedded ? 12 : 14 }}
          >
            {error}
          </Text>
        )}

        {/* CTA Button */}
        <Pressable
          onPress={handleFormSubmit}
          disabled={isPreview || isSubmitting}
          style={{
            height: isEmbedded ? 44 : 56,
            borderRadius: 14,
            backgroundColor: brandColor,
            justifyContent: "center",
            alignItems: "center",
            opacity: isSubmitting ? 0.7 : 1,
          }}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              className="text-white font-extrabold"
              style={{ fontSize: isEmbedded ? 15 : 18 }}
            >
              {buttonLabel || "Join Waitlist"}
            </Text>
          )}
        </Pressable>
      </View>

      {/* Follow Section */}
      {socialHandle && (
        <Text
          className="text-center text-neutral-500 font-medium"
          style={{
            fontSize: isEmbedded ? 13 : 16,
            marginTop: isEmbedded ? 16 : 24,
            marginBottom: isEmbedded ? 12 : 18,
          }}
        >
          Follow{" "}
          <Text
            className="font-bold"
            style={{ color: brandColor }}
            onPress={handleSocialPress}
          >
            {socialHandle.startsWith("@") ? socialHandle : `@${socialHandle}`}
          </Text>
          {" "}for updates{" "}
          <Text style={{ marginLeft: 4 }}>↗</Text>
        </Text>
      )}

      {/* Bottom Promo Image */}
      {showBottomImage && bottomPromoImageUrl && (
        <View
          style={{
            marginTop: socialHandle ? 0 : isEmbedded ? 16 : 24,
            marginBottom: isEmbedded ? 16 : 24,
            maxWidth: 820,
            alignSelf: "center",
            width: "100%",
            borderRadius: 12,
            overflow: "hidden",
            // Shadow effect on container
            shadowColor: "#101828",
            shadowOffset: { width: 0, height: 18 },
            shadowOpacity: 0.1,
            shadowRadius: 48,
          }}
        >
          <Image
            source={{ uri: bottomPromoImageUrl }}
            style={{
              width: "100%",
              // Use dynamic aspect ratio from image, fallback to 16:9 while loading
              aspectRatio: promoImageAspectRatio || 16 / 9,
            }}
            resizeMode="contain"
          />
        </View>
      )}

      {/* Footer */}
      <Text
        className="text-center"
        style={{
          fontSize: isEmbedded ? 11 : 14,
          color: "#98A2B3",
          marginTop: isEmbedded ? 12 : 18,
        }}
      >
        Powered by Valoji App
      </Text>
    </View>
  );
}
