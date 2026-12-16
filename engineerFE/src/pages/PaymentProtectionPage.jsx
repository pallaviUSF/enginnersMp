import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  Layers3,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { publicApiRequest } from '../auth'
import './PaymentProtectionPage.css'

const protections = [
  {
    title: 'Escrow',
    icon: LockKeyhole,
    description: "Funds you commit are held by a segregated payment institution, not by the platform's operating accounts. They are not ours, cannot be used by us, and are not exposed to our solvency. Neither party can withdraw escrowed funds unilaterally: release requires your acceptance or a determination from the resolution process.",
    points: [
      'Segregated client money account',
      'No unilateral withdrawal by either party',
      'Held through any open dispute',
    ],
  },
  {
    title: 'Milestone funding',
    icon: Layers3,
    description: 'You fund one milestone at a time, not the whole contract. Work should not begin on an unfunded milestone — engineers can see funding status before committing time, and clients never have more capital committed than the next inspectable stage of work.',
    points: [
      'Fund the next milestone only',
      'Funding status visible to both sides',
      'Each milestone ends in something inspectable',
    ],
  },
  {
    title: 'Hourly tracking',
    icon: Clock3,
    description: 'Hourly contracts run against a weekly cap you set. Hours are logged with work descriptions, a weekly summary is issued before billing, and you have a review window to query entries. Hours above the cap are not billable unless you raise it in advance, so an hourly contract cannot silently overrun.',
    points: [
      'Weekly cap set by the client',
      'Work descriptions on every entry',
      'Review window before each billing',
    ],
  },
  {
    title: 'Acceptance criteria',
    icon: CheckCircle2,
    description: 'Criteria are written and agreed at award, before work starts, and derived from the deliverable list rather than invented at review time. This converts an open-ended judgement about quality into a checkable test that a third party could apply — which is what makes the resolution process able to reach a defensible answer.',
    points: [
      'Agreed in writing at award',
      'Derived from the deliverable list',
      'Checkable by someone who did not do the work',
    ],
  },
  {
    title: 'Revision flow',
    icon: ArrowRight,
    description: 'Where a deliverable does not yet meet the agreed criteria, you request a revision within the agreed allowance at no extra cost. Where the request is for something outside the agreed scope, that is a change request and must state its cost and schedule impact before the work is performed.',
    points: [
      'Revisions correct against agreed criteria',
      'Change requests price new scope first',
      'Both recorded against the contract baseline',
    ],
  },
  {
    title: 'Resolution',
    icon: ShieldCheck,
    description: 'If revisions do not resolve it, either party opens a case. Both submit the brief, proposal, acceptance criteria, transmittals and delivered files. A specialist with relevant technical background assesses it against what was contracted, referring to an independent discipline expert where the question is genuinely technical.',
    points: [
      'Escrow held throughout',
      'Assessed against the contract, not persuasiveness',
      'Written, reasoned determination',
    ],
  },
]

const steps = [
  {
    actor: 'Client funds',
    title: 'Award and funding',
    description: 'Acceptance criteria and milestone structure are fixed. You fund milestone one into escrow. The workroom opens and the engineer can see the funds are committed before starting.',
  },
  {
    actor: 'Engineer delivers',
    title: 'Work and transmittal',
    description: 'The engineer performs the work and issues the deliverable as a transmittal with a revision number, date and stated purpose. The submission timestamp starts the review period.',
  },
  {
    actor: 'Client reviews',
    title: 'Review period — 14 days',
    description: 'You review against the acceptance criteria. Accept, or request a revision citing the specific criterion not met. Silence is not acceptance, but nor is it a strategy — see escalation below.',
  },
  {
    actor: 'Both',
    title: 'Revision cycle, if needed',
    description: 'The engineer revises within the agreed allowance. Each revision restarts a shorter seven-day review period. Requests that exceed the agreed scope are redirected to a change request.',
  },
  {
    actor: 'Client accepts',
    title: 'Acceptance and release',
    description: "Acceptance releases that milestone's funds from escrow and triggers the transaction fee. The next milestone can then be funded. Released funds are withdrawable after a five-day settlement hold.",
  },
  {
    actor: 'Engineer escalates',
    title: 'Escalation, if stalled',
    description: 'If no acceptance or revision request arrives within 14 days, the engineer can escalate to review. This is an assessment against the acceptance criteria, not an automatic release — but a deliverable meeting the agreed criteria will be found to meet them.',
  },
]

const refundScenarios = [
  {
    scenario: 'Milestone funded, work not started',
    outcome: 'Full refund',
    kind: 'positive',
    detail: "Refunded on request by either party's cancellation, with the transaction fee refunded in full alongside it.",
  },
  {
    scenario: 'Work started, cancelled by mutual agreement',
    outcome: 'Negotiated split',
    kind: 'neutral',
    detail: "Parties agree a proportion reflecting work performed. Where they cannot agree, the resolution process apportions it against the milestone's stated deliverables.",
  },
  {
    scenario: 'Deliverable does not meet agreed acceptance criteria',
    outcome: 'Revision, then refund if unresolved',
    kind: 'neutral',
    detail: 'Revisions are attempted first. Where revisions fail or are refused, a determination can direct a full or partial refund.',
  },
  {
    scenario: 'Engineer abandons the contract',
    outcome: 'Full refund of unaccepted milestones',
    kind: 'positive',
    detail: 'After a non-response period with documented attempts to contact, unaccepted escrowed funds are returned in full.',
  },
  {
    scenario: 'Confirmed misrepresentation of credentials or licence',
    outcome: 'Full refund',
    kind: 'positive',
    detail: 'Where trust and safety confirms falsified credentials or misrepresented registration material to the engagement, all escrowed funds are returned regardless of work performed.',
  },
  {
    scenario: 'Confirmed plagiarism in the deliverable',
    outcome: 'Full refund',
    kind: 'positive',
    detail: "Delivered work found to be another party's is refunded in full, and the contract terminated.",
  },
  {
    scenario: 'Milestone accepted, defect found later',
    outcome: 'Not automatically refundable',
    kind: 'negative',
    detail: 'Acceptance is your confirmation the deliverable met the agreed criteria. A later defect is a dispute assessed against the contract, and may fall outside platform remedies entirely — this is where professional indemnity insurance matters.',
  },
  {
    scenario: 'Client changed their mind after acceptance',
    outcome: 'No refund',
    kind: 'negative',
    detail: 'Accepted work has been delivered and confirmed. Changing requirements after acceptance is new scope, not a refund case.',
  },
]

const exclusions = [
  {
    title: 'The technical correctness of the work',
    description: 'Escrow protects against not receiving what was contracted. It does not and cannot warrant that an analysis is right, that a design is optimal, or that a conclusion is sound. The platform does not review calculations for correctness and is not an engineering firm. Technical responsibility rests with the engineer who performed the work.',
  },
  {
    title: 'Consequential losses',
    description: 'Platform remedies are limited to the escrowed contract value. Delay costs, lost production, remediation of built work, third-party claims and reputational loss are outside what a determination can address. Where those exposures are material, the answer is a contract with an appropriately insured party, not a marketplace escrow.',
  },
  {
    title: 'Anything transacted off-platform',
    description: 'Payments made directly, work performed outside a platform contract, or scope agreed in a side conversation and never recorded as a change request carry no protection of any kind. Soliciting off-platform payment specifically to evade escrow is itself a removable offence.',
  },
  {
    title: 'Work accepted and later found defective',
    description: "Acceptance is a substantive act: it is your confirmation that the deliverable met the agreed criteria. Latent defects discovered afterwards are a matter between you and the engineer, and potentially their professional indemnity insurer — not an escrow matter.",
  },
  {
    title: 'Scope that was never agreed',
    description: 'If it is not in the brief, the proposal, the deliverable list or an accepted change request, it is not in the contract and a determination will not read it in. This cuts both ways and is the reason exclusions are displayed as prominently as deliverables.',
  },
  {
    title: 'Regulatory approval outcomes',
    description: "Whether an authority approves a submission depends on factors well beyond the deliverable's quality. Rejection by a building control body, regulator or notified body is not in itself a failure of the engineer's contracted scope.",
  },
  {
    title: 'Certification and sign-off the engineer was never able to provide',
    description: "If your project requires certification by a professional registered in your jurisdiction, and you engaged an engineer who is not, no escrow arrangement repairs that. Confirming required authorisations before award is the client's responsibility.",
  },
  {
    title: 'Legal determination of IP ownership',
    description: 'We hold funds and preserve the record, but ownership disputes are legal questions for a competent forum. A platform determination cannot transfer or adjudicate IP rights.',
  },
]

export default function PaymentProtectionPage() {
  const [faqs, setFaqs] = useState([])
  const [faqLoading, setFaqLoading] = useState(true)
  const [faqError, setFaqError] = useState('')

  useEffect(() => {
    let active = true
    publicApiRequest('/projects/faqs?page=payment-protection')
      .then(result => {
        if (!Array.isArray(result.data?.projectFaqs)) {
          throw new Error('The FAQ response is invalid.')
        }
        if (active) setFaqs(result.data.projectFaqs)
      })
      .catch(error => {
        if (active) setFaqError(error.message || 'Unable to load payment protection FAQs.')
      })
      .finally(() => {
        if (active) setFaqLoading(false)
      })

    return () => { active = false }
  }, [])

  return (
    <div className="payment-protection">
      <section className="pp-hero">
        <div className="pp-container">
          <nav className="pp-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Payment protection</span>
          </nav>
          <div className="pp-hero-copy">
            <span className="pp-eyebrow">Payment protection</span>
            <h1>Money moves when work is accepted, not before</h1>
            <p>
              Escrow with milestone funding, acceptance criteria fixed in writing at award, a bounded
              revision flow and a documented resolution process — plus a plain list of what none of
              this covers.
            </p>
          </div>
          <div className="pp-stats" aria-label="Payment protection at a glance">
            <div><strong>Segregated</strong><span>Client money, held externally</span></div>
            <div><strong>14 days</strong><span>Standard review period</span></div>
            <div><strong>10 business days</strong><span>Determination after submissions</span></div>
            <div><strong>Held</strong><span>Escrow throughout any dispute</span></div>
          </div>
        </div>
      </section>

      <section className="pp-section pp-protections" aria-label="How payment protection works">
        <div className="pp-container">
          <header className="pp-protections-heading">
            <div>
              <span className="pp-eyebrow">The safeguards</span>
              <h2>Six safeguards. One clear payment process.</h2>
            </div>
            <p>From funding to acceptance, each step has a defined purpose, a record both parties can see, and clear boundaries.</p>
          </header>
          <div className="pp-protection-grid">
            {protections.map(({ title, icon: Icon, description, points }, index) => (
              <article className="pp-protection-row" key={title}>
                <div className="pp-protection-marker">
                  <span className="pp-protection-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <span className="pp-protection-icon">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                </div>
                <div className="pp-protection-content">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <ul className="pp-protection-points">
                  {points.map(point => (
                    <li key={point}><Check size={14} aria-hidden="true" /><span>{point}</span></li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pp-section pp-section-tint">
        <div className="pp-container">
          <header className="pp-section-heading">
            <span className="pp-eyebrow">The sequence</span>
            <h2>What happens, in order, on every milestone</h2>
            <p>The same sequence runs on a $400 service and a $400,000 programme.</p>
          </header>
          <ol className="pp-step-grid">
            {steps.map(({ actor, title, description }, index) => (
              <li className="pp-step-card" key={title}>
                <div className="pp-step-meta">
                  <span className="pp-step-number">{index + 1}</span>
                  <span className="pp-step-actor">{actor}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="pp-section pp-refunds">
        <div className="pp-container">
          <header className="pp-section-heading">
            <span className="pp-eyebrow">Refund conditions</span>
            <h2>When money comes back, and when it does not</h2>
            <p>Stated as scenarios rather than as principles, because principles are where refund policies become unreadable.</p>
          </header>
          <div className="pp-table-scroll" role="region" aria-label="Refund conditions by scenario" tabIndex="0">
            <table className="pp-refund-table">
              <thead>
                <tr><th scope="col">Scenario</th><th scope="col">Outcome</th><th scope="col">Detail</th></tr>
              </thead>
              <tbody>
                {refundScenarios.map(({ scenario, outcome, kind, detail }) => (
                  <tr key={scenario}>
                    <th scope="row">{scenario}</th>
                    <td><span className={`pp-outcome pp-outcome-${kind}`}>{outcome}</span></td>
                    <td>{detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="pp-fee-note">
            Transaction fees are refunded alongside any refunded milestone. Payment processing fees on
            refunded amounts are returned in full. See <Link to="/for-engineers#calculator">pricing</Link> for the fee schedule.
          </p>
        </div>
      </section>

      <section className="pp-section pp-section-tint pp-exclusions">
        <div className="pp-container">
          <header className="pp-section-heading">
            <span className="pp-eyebrow">What is not covered</span>
            <h2>The limits, stated plainly</h2>
            <p>Escrow protects the transaction. It does not underwrite the engineering, and no marketplace mechanism can.</p>
          </header>
          <div className="pp-exclusion-grid">
            {exclusions.map(({ title, description }) => (
              <article className="pp-exclusion-card" key={title}>
                <span className="pp-icon-tile pp-icon-tile-alert"><X size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <aside className="pp-disclaimer" role="note">
            <ShieldAlert size={19} aria-hidden="true" />
            <p>
              <strong>Escrow is not insurance, and a badge is not a licence.</strong> Payment protection
              addresses whether you received what was contracted. It does not warrant the technical
              correctness of engineering work, does not cover consequential loss, and is not a substitute
              for the engineer carrying appropriate professional indemnity cover. Platform verification
              is not a licence to practise and confers no authority to stamp, seal or certify work in any
              jurisdiction. See the <Link to="/legal/professional-disclaimer">professional disclaimer</Link>.
            </p>
          </aside>
        </div>
      </section>

      <section className="pp-section pp-faq">
        <div className="pp-faq-inner">
          <header className="pp-section-heading">
            <span className="pp-eyebrow">Questions</span>
            <h2>Escrow, acceptance and resolution</h2>
          </header>
          {faqLoading && <p className="pp-faq-message" role="status">Loading FAQs…</p>}
          {faqError && <p className="pp-faq-message pp-faq-message-error" role="alert">{faqError}</p>}
          {!faqLoading && !faqError && faqs.length === 0 && (
            <p className="pp-faq-message">There are no published FAQs yet.</p>
          )}
          {!faqLoading && !faqError && faqs.length > 0 && (
            <div className="pp-faq-list">
              {faqs.map(({ _id, question, answer }, index) => (
                <details key={_id} open={index === 0}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="pp-section pp-cta-section">
        <div className="pp-container">
          <div className="pp-cta">
            <div>
              <h2>Fund the first milestone, not the whole contract</h2>
              <p>Every engagement runs the same way: criteria agreed in writing, one milestone funded at a time, and release only on your acceptance.</p>
              <div className="pp-cta-actions">
                <Link to="/post-project" className="pp-button pp-button-primary">Post a project <ArrowRight size={16} /></Link>
                <Link to="/how-it-works" className="pp-button pp-button-outline">Read the help centre</Link>
              </div>
            </div>
            <ul className="pp-cta-points">
              <li><Check size={16} aria-hidden="true" />Segregated client money, held outside our operating accounts</li>
              <li><Check size={16} aria-hidden="true" />No time-based automatic release on milestone contracts</li>
              <li><Check size={16} aria-hidden="true" />Escrow held through any open dispute</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}
