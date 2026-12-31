import AnnotatedMessage from "../components/AnnotatedMessage.jsx";
import EffectRow from "../components/EffectRow.jsx";
import StatusLabel from "../components/StatusLabel.jsx";

// One client's story in five cards. The words match what the app itself would show.
const MESSAGE = "Customers should be able to pay online. Add discounts and an admin panel. We need it in 15 days.";
const MARKS = [
  { id: "pay", status: "confirmed", evidence: { quote: "pay online" } },
  { id: "deadline", status: "confirmed", evidence: { quote: "in 15 days" } },
  { id: "discounts", status: "unclear", evidence: { quote: "Add discounts" } },
];

const at = (ms) => ({ "--at": `${ms}ms` });

function MessageCard() {
  return (
    <div className="appear max-w-[540px] rounded-sheet rounded-bl-none bg-paper p-5 sm:p-6" style={at(250)}>
      <p className="note font-semibold">Client</p>
      <AnnotatedMessage message={MESSAGE} items={[]} className="text-[20px] sm:text-[25px] lg:text-[29px]" />
    </div>
  );
}

function XRayCard() {
  const findings = [
    ["confirmed", "Online payment, deadline", 600],
    ["unclear", "What kind of discounts", 1300],
    ["missing", "Payment gateway", 2000],
  ];
  return (
    <>
      <AnnotatedMessage message={MESSAGE} items={MARKS} className="text-[18px] sm:text-[25px]" />
      <dl className="mt-4 space-y-2 sm:mt-5 sm:space-y-2.5">
        {findings.map(([status, text, ms]) => (
          <div key={status} className="appear grid grid-cols-[104px_minmax(0,1fr)] items-baseline" style={at(ms)}>
            <dt><StatusLabel status={status} /></dt>
            <dd className="font-medium">{text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function QuestionsCard() {
  return (
    <ol className="space-y-3">
      <li className="appear rounded-control bg-paper p-5" style={at(250)}>
        <p className="text-[19px] leading-[1.35] font-semibold">Which payment gateway do you want to use?</p>
        <p className="appear mt-1.5 font-medium text-blocked-ink" style={at(1200)}>Blocks Checkout flow until answered</p>
      </li>
      <li className="appear rounded-control bg-paper p-5" style={at(650)}>
        <p className="text-[19px] leading-[1.35] font-semibold">Do you want coupon codes, sale prices or automatic discounts?</p>
      </li>
    </ol>
  );
}

// Two versions of a part share one place: "before" fades out as "after" fades in.
function Swap({ before, after, ms }) {
  return (
    <div className="grid justify-items-start *:col-start-1 *:row-start-1">
      <div className="appear w-full" style={at(ms)}>{after}</div>
      <div className="leave w-full" style={at(ms)}>{before}</div>
    </div>
  );
}

function ImpactCard() {
  return (
    <div className="space-y-4">
      <div className="rounded-control bg-paper p-5">
        <Swap ms={1900} before={<StatusLabel status="missing" />} after={<StatusLabel status="answered" />} />
        <p className="mt-2 text-[22px] leading-tight font-bold">Payment gateway</p>
        <p className="mt-3 flex min-h-11 items-center rounded-control border border-edge px-3.5">
          <span className="appear font-medium" style={at(1100)}>Razorpay</span>
        </p>
      </div>
      <Swap
        ms={2300}
        before={<ul><EffectRow title="Checkout flow" effect="Blocked" /></ul>}
        after={<ul><EffectRow title="Checkout flow" effect="Unblocked" /></ul>}
      />
    </div>
  );
}

function BriefCard() {
  const sections = [
    ["Confirmed requirements", "Online payment", 250],
    ["Constraints and timeline", "15-day deadline", 500],
    ["Unclear points", "What kind of discounts", 750],
    ["Answered by client", "Payment gateway: Razorpay", 1500],
  ];
  return (
    <>
      <dl className="grid gap-x-6 gap-y-5 rounded-control bg-paper p-5 sm:grid-cols-2 sm:p-6">
        {sections.map(([title, text, ms]) => (
          <div key={title} className="appear" style={at(ms)}>
            <dt className="note">{title}</dt>
            <dd className="text-[18px] leading-[1.35] font-semibold">{text}</dd>
          </div>
        ))}
      </dl>
      {/* A drawing of the app's button, so it is not a real one. No room for it on phones. */}
      <span className="btn-primary appear mt-5 max-sm:hidden" style={at(2200)}>Copy brief</span>
    </>
  );
}

// "summary" is what a screen reader hears instead of the drawing.
export const CARDS = [
  { name: "Message", title: "It starts with a message like this", Card: MessageCard, summary: `The client writes: “${MESSAGE}”` },
  { name: "X-Ray", title: "See what’s clear, vague and missing", Card: XRayCard, summary: "Confirmed: online payment and a 15-day deadline. Unclear: what kind of discounts. Missing: the payment gateway." },
  { name: "Questions", title: "Get the questions to send back", Card: QuestionsCard, summary: "Which payment gateway do you want to use? This blocks the checkout flow until answered. Do you want coupon codes, sale prices or automatic discounts?" },
  { name: "Impact", title: "See what one answer unblocks", Card: ImpactCard, summary: "The client answers Razorpay for the payment gateway, and the checkout flow changes from blocked to unblocked." },
  { name: "Brief", title: "Copy a brief you can quote from", Card: BriefCard, summary: "Confirmed: online payment. Timeline: 15 days. Unclear: what kind of discounts. Answered by client: payment gateway, Razorpay." },
];
