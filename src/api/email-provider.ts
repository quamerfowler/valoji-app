/**
 * Email Provider Abstraction Layer
 *
 * A generic interface for sending emails that can be plugged into any
 * email service provider (SendGrid, SES, Mailgun, etc.)
 *
 * For MVP, this uses a mock provider. In production, implement the actual
 * provider by creating a class that implements IEmailProvider.
 */

import { EmailSendResult, EmailProviderConfig, CampaignRecipient } from "../types/models";
import { generateEmailHtml } from "../utils/markdownToHtml";
import { markdownToText, personalizeText } from "../utils/markdownToText";

/**
 * Email content structure
 */
export interface EmailContent {
  to: string;
  toName?: string;
  subject: string;
  body: string; // Markdown-style body
  htmlBody?: string; // Pre-rendered HTML (optional)
  textBody?: string; // Pre-rendered plain text (optional)
  heroImageUrl?: string;
  replyTo?: string;
  fromDisplayName?: string;
}

/**
 * Email provider interface
 * Implement this interface to add support for any email service
 */
export interface IEmailProvider {
  /**
   * Send a single email
   */
  sendEmail(content: EmailContent): Promise<EmailSendResult>;

  /**
   * Send multiple emails (batch)
   * Default implementation calls sendEmail for each recipient
   */
  sendBatch(contents: EmailContent[]): Promise<EmailSendResult[]>;

  /**
   * Validate an email address format
   */
  isValidEmail(email: string): boolean;
}

/**
 * Default configuration - uses environment variables
 */
const DEFAULT_CONFIG: EmailProviderConfig = {
  fromAddress: process.env.EMAIL_FROM_ADDRESS || "updates@valoji.com",
  fromName: process.env.EMAIL_FROM_NAME || "Valoji Updates",
  apiKey: process.env.EMAIL_PROVIDER_API_KEY || "",
};

/**
 * Simple email validation regex
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Mock Email Provider
 *
 * Simulates email sending for development/testing.
 * Replace with real provider (SendGrid, SES, etc.) in production.
 */
export class MockEmailProvider implements IEmailProvider {
  private config: EmailProviderConfig;
  private simulatedDelayMs: number;
  private failureRate: number; // 0-1, percentage of emails that will "fail"

  constructor(
    config: EmailProviderConfig = DEFAULT_CONFIG,
    options: { simulatedDelayMs?: number; failureRate?: number } = {}
  ) {
    this.config = config;
    this.simulatedDelayMs = options.simulatedDelayMs ?? 50;
    this.failureRate = options.failureRate ?? 0.02; // 2% failure rate by default
  }

  isValidEmail(email: string): boolean {
    return EMAIL_REGEX.test(email);
  }

  async sendEmail(content: EmailContent): Promise<EmailSendResult> {
    // Validate email format
    if (!this.isValidEmail(content.to)) {
      return {
        email: content.to,
        success: false,
        error: "Invalid email format",
      };
    }

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, this.simulatedDelayMs));

    // Simulate random failures for realistic testing
    const shouldFail = Math.random() < this.failureRate;
    if (shouldFail) {
      return {
        email: content.to,
        success: false,
        error: "Simulated delivery failure",
      };
    }

    // Generate HTML and text if not provided
    const htmlBody = content.htmlBody || generateEmailHtml(content.subject, content.body, content.heroImageUrl);
    const textBody = content.textBody || markdownToText(content.body);

    // Log the email that would be sent (for debugging)
    console.log(`[MockEmailProvider] Email sent:
      To: ${content.toName ? `${content.toName} <${content.to}>` : content.to}
      From: ${content.fromDisplayName || this.config.fromName} <${this.config.fromAddress}>
      Reply-To: ${content.replyTo || "none"}
      Subject: ${content.subject}
      Hero Image: ${content.heroImageUrl || "none"}
      HTML length: ${htmlBody.length} chars
      Text length: ${textBody.length} chars
    `);

    return {
      email: content.to,
      success: true,
    };
  }

  async sendBatch(contents: EmailContent[]): Promise<EmailSendResult[]> {
    // Process emails in parallel with a concurrency limit
    const results: EmailSendResult[] = [];
    const CONCURRENCY = 10;

    for (let i = 0; i < contents.length; i += CONCURRENCY) {
      const batch = contents.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.all(
        batch.map(content => this.sendEmail(content))
      );
      results.push(...batchResults);
    }

    return results;
  }
}

/**
 * SendGrid Email Provider (Production-ready template)
 *
 * Sends HTML emails with plain text fallback via SendGrid API.
 * Uncomment and configure when ready to use SendGrid.
 */
// export class SendGridEmailProvider implements IEmailProvider {
//   private apiKey: string;
//   private fromAddress: string;
//   private fromName: string;
//
//   constructor(config: EmailProviderConfig) {
//     this.apiKey = config.apiKey;
//     this.fromAddress = config.fromAddress;
//     this.fromName = config.fromName;
//   }
//
//   isValidEmail(email: string): boolean {
//     return EMAIL_REGEX.test(email);
//   }
//
//   async sendEmail(content: EmailContent): Promise<EmailSendResult> {
//     if (!this.isValidEmail(content.to)) {
//       return { email: content.to, success: false, error: "Invalid email format" };
//     }
//
//     try {
//       // Generate HTML and plain text from markdown body
//       const htmlBody = content.htmlBody || generateEmailHtml(content.subject, content.body, content.heroImageUrl);
//       const textBody = content.textBody || markdownToText(content.body);
//
//       const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
//         method: "POST",
//         headers: {
//           "Authorization": `Bearer ${this.apiKey}`,
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           personalizations: [{
//             to: [{ email: content.to, name: content.toName }],
//           }],
//           from: {
//             email: this.fromAddress,
//             name: content.fromDisplayName || this.fromName,
//           },
//           reply_to: content.replyTo ? { email: content.replyTo } : undefined,
//           subject: content.subject,
//           content: [
//             {
//               type: "text/plain",
//               value: textBody,
//             },
//             {
//               type: "text/html",
//               value: htmlBody,
//             },
//           ],
//         }),
//       });
//
//       if (!response.ok) {
//         const errorText = await response.text();
//         return { email: content.to, success: false, error: errorText };
//       }
//
//       return { email: content.to, success: true };
//     } catch (error) {
//       return {
//         email: content.to,
//         success: false,
//         error: error instanceof Error ? error.message : "Unknown error",
//       };
//     }
//   }
//
//   async sendBatch(contents: EmailContent[]): Promise<EmailSendResult[]> {
//     // SendGrid supports batch sending via personalizations
//     // For simplicity, we send one at a time with rate limiting
//     const results: EmailSendResult[] = [];
//     for (const content of contents) {
//       results.push(await this.sendEmail(content));
//       // Rate limit: ~100 emails per second
//       await new Promise(resolve => setTimeout(resolve, 10));
//     }
//     return results;
//   }
// }

/**
 * Factory function to get the configured email provider
 */
let emailProviderInstance: IEmailProvider | null = null;

export function getEmailProvider(): IEmailProvider {
  if (!emailProviderInstance) {
    // For now, use MockEmailProvider
    // In production, check EMAIL_PROVIDER env var and instantiate the right provider
    emailProviderInstance = new MockEmailProvider(DEFAULT_CONFIG, {
      simulatedDelayMs: 30, // Faster for better UX in dev
      failureRate: 0.01, // 1% failure rate
    });
  }
  return emailProviderInstance;
}

/**
 * Set a custom email provider (useful for testing)
 */
export function setEmailProvider(provider: IEmailProvider): void {
  emailProviderInstance = provider;
}

/**
 * Personalize email body with recipient data
 * Supports simple template variables like {{name}}
 */
export function personalizeEmailBody(
  template: string,
  recipient: CampaignRecipient
): string {
  let body = template;

  // Replace {{name}} with recipient name or fallback
  const name = recipient.name || "there";
  body = body.replace(/\{\{name\}\}/gi, name);

  return body;
}

/**
 * Build email content for a campaign recipient
 * Now supports markdown-style body and hero images
 */
export function buildEmailContent(
  recipient: CampaignRecipient,
  subject: string,
  bodyTemplate: string,
  options: {
    replyTo?: string;
    fromDisplayName?: string;
    heroImageUrl?: string;
  } = {}
): EmailContent {
  // Personalize the markdown body
  const personalizedBody = personalizeEmailBody(bodyTemplate, recipient);

  // Generate HTML and text versions
  const htmlBody = generateEmailHtml(subject, personalizedBody, options.heroImageUrl);
  const textBody = markdownToText(personalizedBody) + "\n\n---\nSent via Valoji";

  return {
    to: recipient.email,
    toName: recipient.name,
    subject,
    body: personalizedBody,
    htmlBody,
    textBody,
    heroImageUrl: options.heroImageUrl,
    replyTo: options.replyTo,
    fromDisplayName: options.fromDisplayName,
  };
}
