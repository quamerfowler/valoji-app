import React, { useState, useEffect } from "react";
import { View, Text, Image, TextInput, Pressable, Linking, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";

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
  // Explainer video
  showExplainerVideo?: boolean;
  explainerVideoId?: string;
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
  showExplainerVideo = false,
  explainerVideoId,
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

  // Video loading state
  const [videoError, setVideoError] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);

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

  const handleOpenYouTube = () => {
    if (explainerVideoId) {
      Linking.openURL(`https://www.youtube.com/watch?v=${explainerVideoId}`).catch(() => {
        // Silently fail if URL cannot be opened
      });
    }
  };

  const handlePlayVideo = () => {
    setVideoLoading(true);
    setVideoPlaying(true);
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

      {/* Explainer Video */}
      {showExplainerVideo && explainerVideoId && (
        <View
          style={{
            maxWidth: 560,
            alignSelf: "center",
            width: "100%",
            marginBottom: isEmbedded ? 14 : 24,
            borderRadius: isEmbedded ? 10 : 16,
            overflow: "hidden",
            backgroundColor: "#000",
          }}
        >
          {isPreview ? (
            // Show thumbnail in preview mode
            <View style={{ aspectRatio: 16 / 9, position: "relative" }}>
              <Image
                source={{ uri: `https://img.youtube.com/vi/${explainerVideoId}/hqdefault.jpg` }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: isEmbedded ? 40 : 56,
                    height: isEmbedded ? 40 : 56,
                    borderRadius: isEmbedded ? 20 : 28,
                    backgroundColor: "rgba(0,0,0,0.6)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      width: 0,
                      height: 0,
                      borderLeftWidth: isEmbedded ? 12 : 16,
                      borderTopWidth: isEmbedded ? 7 : 10,
                      borderBottomWidth: isEmbedded ? 7 : 10,
                      borderLeftColor: "#FFFFFF",
                      borderTopColor: "transparent",
                      borderBottomColor: "transparent",
                      marginLeft: isEmbedded ? 3 : 4,
                    }}
                  />
                </View>
              </View>
            </View>
          ) : !videoPlaying ? (
            // Show thumbnail with play button - tap to start video
            <Pressable
              onPress={handlePlayVideo}
              style={{ aspectRatio: 16 / 9, position: "relative" }}
            >
              <Image
                source={{ uri: `https://img.youtube.com/vi/${explainerVideoId}/hqdefault.jpg` }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: isEmbedded ? 48 : 64,
                    height: isEmbedded ? 48 : 64,
                    borderRadius: isEmbedded ? 24 : 32,
                    backgroundColor: "rgba(0,0,0,0.7)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      width: 0,
                      height: 0,
                      borderLeftWidth: isEmbedded ? 14 : 18,
                      borderTopWidth: isEmbedded ? 9 : 11,
                      borderBottomWidth: isEmbedded ? 9 : 11,
                      borderLeftColor: "#FFFFFF",
                      borderTopColor: "transparent",
                      borderBottomColor: "transparent",
                      marginLeft: isEmbedded ? 4 : 5,
                    }}
                  />
                </View>
              </View>
            </Pressable>
          ) : (
            // Show actual video player - autoplays when loaded
            <View style={{ aspectRatio: 16 / 9, position: "relative" }}>
              {videoLoading && (
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 10,
                    backgroundColor: "#000",
                  }}
                >
                  <Image
                    source={{ uri: `https://img.youtube.com/vi/${explainerVideoId}/hqdefault.jpg` }}
                    style={{ position: "absolute", width: "100%", height: "100%", opacity: 0.5 }}
                    resizeMode="cover"
                  />
                  <ActivityIndicator color="#FFFFFF" size="large" />
                </View>
              )}
              <WebView
                source={{
                  html: `
                    <!DOCTYPE html>
                    <html>
                      <head>
                        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
                        <style>
                          * { margin: 0; padding: 0; box-sizing: border-box; }
                          html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
                          #player { width: 100%; height: 100%; }
                        </style>
                      </head>
                      <body>
                        <div id="player"></div>
                        <script>
                          var tag = document.createElement('script');
                          tag.src = "https://www.youtube.com/iframe_api";
                          var firstScriptTag = document.getElementsByTagName('script')[0];
                          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

                          var player;
                          var loadTimeout;

                          function onYouTubeIframeAPIReady() {
                            loadTimeout = setTimeout(function() {
                              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'timeout' }));
                            }, 15000);

                            player = new YT.Player('player', {
                              videoId: '${explainerVideoId}',
                              playerVars: {
                                autoplay: 1,
                                playsinline: 1,
                                rel: 0,
                                modestbranding: 1,
                                showinfo: 0,
                                controls: 1,
                                fs: 1
                              },
                              events: {
                                'onReady': onPlayerReady,
                                'onError': onPlayerError,
                                'onStateChange': onPlayerStateChange
                              }
                            });
                          }

                          function onPlayerReady(event) {
                            clearTimeout(loadTimeout);
                            event.target.playVideo();
                            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
                          }

                          function onPlayerStateChange(event) {
                            if (event.data === YT.PlayerState.PLAYING) {
                              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'playing' }));
                            }
                          }

                          function onPlayerError(event) {
                            clearTimeout(loadTimeout);
                            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', code: event.data }));
                          }
                        </script>
                      </body>
                    </html>
                  `,
                }}
                style={{ flex: 1, backgroundColor: "#000" }}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                allowsFullscreenVideo={true}
                onMessage={(event) => {
                  try {
                    const data = JSON.parse(event.nativeEvent.data);
                    if (data.type === "ready" || data.type === "playing") {
                      setVideoLoading(false);
                    } else if (data.type === "error" || data.type === "timeout") {
                      setVideoLoading(false);
                      setVideoError(true);
                      setVideoPlaying(false);
                    }
                  } catch {
                    // Ignore parse errors
                  }
                }}
                onError={() => {
                  setVideoLoading(false);
                  setVideoError(true);
                  setVideoPlaying(false);
                }}
                onHttpError={() => {
                  setVideoLoading(false);
                  setVideoError(true);
                  setVideoPlaying(false);
                }}
                originWhitelist={["*"]}
                mixedContentMode="always"
              />
            </View>
          )}
        </View>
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
            marginTop: socialHandle ? (isEmbedded ? 24 : 42) : isEmbedded ? 16 : 24,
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
