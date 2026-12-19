import { Link } from "react-router-dom";
import SEO from "../components/shared/SEO";

const policySections = [
  {
    title: "Refund eligibility",
    paragraphs: [
      "Refund requests are reviewed individually. We consider the purchase, payment status, service access or use, the reason for the request, and any consumer rights that apply to you. A request is not an automatic refund, and submitting one does not guarantee approval.",
      "Duplicate charges, a verified payment where access was not provided, or an unauthorized transaction may be reviewed. Requests involving service that has already been substantially used, or that are restricted by applicable law or payment-provider rules, may not qualify. Any mandatory rights under applicable law remain unaffected.",
    ],
  },
  {
    title: "How to request a refund",
    paragraphs: [
      "Email support@intervyo.com from the email address associated with the purchase. Include your Razorpay order or payment ID, purchase date, account email, and a short explanation. Do not send full card numbers, passwords, or one-time codes.",
      "Our support team may ask for information reasonably needed to verify the transaction and assess the request. We will tell you the outcome or request more information by email.",
    ],
  },
  {
    title: "Processing time",
    paragraphs: [
      "There is no fixed review or refund-processing deadline currently published. If a refund is approved, it is submitted through the payment provider where available. The time for a credit to appear depends on Razorpay, your bank, and the original payment method; no specific posting date is guaranteed.",
    ],
  },
  {
    title: "Cancellation and non-refundable situations",
    paragraphs: [
      "Pro access is currently sold as a one-time purchase and does not automatically renew, so there is no recurring plan to cancel. You can stop using the service or delete your account in Account Settings. Account deletion does not itself approve or initiate a refund.",
      "A refund may be unavailable where a payment cannot be verified, the relevant service has already been delivered or substantially used, or applicable law or payment-provider rules do not permit it. Requests are still considered individually and subject to any non-waivable consumer protections.",
    ],
  },
  {
    title: "Contact",
    paragraphs: [
      "Questions about a payment or an existing refund request can be sent to support@intervyo.com. Please include the transaction details above so we can locate the purchase.",
    ],
  },
];

export default function RefundPolicy() {
  return (
    <main className="min-h-screen bg-[#191A1C] px-4 py-12 text-[#E8E3D8] sm:px-8 sm:py-16">
      <SEO
        title="Intervyo Refund Policy"
        description="Learn how Intervyo reviews payment refund requests and how to contact support with transaction details."
        canonical="/refund-policy"
      />
      <article className="mx-auto max-w-4xl">
        <Link
          to="/pricing"
          className="text-sm text-[#D1F48C] underline underline-offset-4 hover:text-white"
        >
          Back to pricing
        </Link>
        <p className="mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-[#aaa]">
          Intervyo
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Refund Policy
        </h1>
        <p className="mt-5 max-w-3xl text-sm leading-7 text-[#b8b4ab] sm:text-base">
          This policy explains how we review refund requests for purchases
          made through Intervyo. Refunds are not automatic or guaranteed, and
          all requests remain subject to applicable consumer law.
        </p>

        <div className="mt-10 space-y-8">
          {policySections.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-5 sm:p-7"
            >
              <h2 className="text-xl font-semibold text-white">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-7 text-[#c5c1b8] sm:text-base">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-8 text-xs leading-6 text-[#88857e]">
          If this policy conflicts with a non-waivable right under the laws
          applicable to you, that right will apply.
        </p>
      </article>
    </main>
  );
}
