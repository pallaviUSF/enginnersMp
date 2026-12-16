const ProjectFaq = require('../../models/admin/projectFaqModel');
const HttpError = require('../../utils/httpError');

const DEFAULT_FAQ_PAGE = 'post-project';

const DEFAULT_PROJECT_FAQS = [
    {
        question: 'Why does this ask so many questions?',
        answer: 'Because engineering work fails on the things a generic brief omits — which standard, which jurisdiction, what input files exist, whether sign-off is needed, and who owns the IP. Answering them now turns your brief into structured data the matching engine can act on and removes a round of questions before anyone can quote.',
    },
    {
        question: 'What if I do not know the answer to something?',
        answer: 'Skip it. Anything left unspecified is flagged as unspecified rather than silently assumed, and engineers can raise it as a question on the project. Guessing an answer is worse than leaving it open.',
    },
    {
        question: 'Does it cost anything to post?',
        answer: 'No. Posting a project, receiving proposals, interviewing, and inviting engineers are all free. You pay only when you fund a milestone and hire.',
    },
    {
        question: 'Can I keep my project confidential?',
        answer: 'Yes. Choose public, invited engineers only, NDA-gated, or restricted visibility. Documents are stored privately and are not included in public project responses.',
    },
    {
        question: 'What happens after I publish?',
        answer: 'Your brief becomes a structured statement of work. Matched engineers are surfaced with an explainable fit score, you can invite specific people, and proposals arrive normalised into one comparison table. When you hire, a workroom opens with milestones, versioned files, RFIs, and approvals.',
    },
].map((faq, order) => ({ ...faq, page: DEFAULT_FAQ_PAGE, order, isActive: true }));

const PAYMENT_PROTECTION_FAQS = [
    {
        question: 'Where is my money actually held?',
        answer: "In a segregated client money account operated by a regulated payment institution, separate from the platform's own operating funds. It is not available to us, does not appear on our balance sheet as our money, and is not exposed to our solvency. Release requires either your acceptance or a determination.",
    },
    {
        question: 'Can funds be released automatically if I do nothing?',
        answer: 'No. Silence is not acceptance and milestone funds are not released just because a review period passes. If no acceptance or revision request arrives within 14 days, the engineer can escalate for a determination against the agreed acceptance criteria.',
    },
    {
        question: 'What if I need more than the agreed revisions?',
        answer: 'The revision allowance is set when the contract is awarded. Work beyond that allowance or outside the agreed scope should be documented as a change request, including its cost and schedule impact, before the additional work begins.',
    },
    {
        question: 'How long does the resolution process take?',
        answer: 'The standard determination period is 10 business days after both parties submit their materials. The reviewer assesses the brief, proposal, acceptance criteria, transmittals and delivered files against the contract.',
    },
    {
        question: 'Is a determination legally binding?',
        answer: 'A platform determination controls the release of funds held in escrow under the platform process. It is not a court judgment and does not decide legal questions such as ownership of intellectual property.',
    },
    {
        question: 'What protects the engineer rather than the client?',
        answer: 'The engineer can see that a milestone is funded before beginning, is paid when the client accepts work that meets the agreed criteria, and can request a determination if a review stalls. The process evaluates the recorded contract and evidence from both parties.',
    },
    {
        question: 'What happens on a chargeback?',
        answer: 'Contact platform support and your payment provider promptly. Keep the project brief, transmittals and scope changes on-platform; a chargeback decision is made by the payment provider and is separate from the platform resolution process.',
    },
].map((faq, order) => ({ ...faq, page: 'payment-protection', order, isActive: true }));

const DEFAULT_FAQS = [...DEFAULT_PROJECT_FAQS, ...PAYMENT_PROTECTION_FAQS];

async function listAll() {
    return ProjectFaq.find({}).sort({ order: 1, createdAt: 1 }).lean();
}

async function listActive(page = DEFAULT_FAQ_PAGE) {
    const filter = { isActive: true };
    if (page === DEFAULT_FAQ_PAGE) {
        filter.$or = [{ page }, { page: { $exists: false } }];
    } else {
        filter.page = page;
    }

    return ProjectFaq.find(filter).sort({ order: 1, createdAt: 1 }).lean();
}

async function create({ page = DEFAULT_FAQ_PAGE, question, answer, order = 0, isActive = true }) {
    return ProjectFaq.create({ page, question, answer, order, isActive });
}

async function update(id, updates) {
    const faq = await ProjectFaq.findById(id);
    if (!faq) throw new HttpError(404, 'FAQ not found');

    ['page', 'question', 'answer', 'order', 'isActive'].forEach((field) => {
        if (updates[field] !== undefined) faq[field] = updates[field];
    });

    return faq.save();
}

async function remove(id) {
    const faq = await ProjectFaq.findByIdAndDelete(id);
    if (!faq) throw new HttpError(404, 'FAQ not found');
    return faq;
}

async function seedDefaults() {
    await ProjectFaq.updateMany(
        { page: { $exists: false } },
        { $set: { page: DEFAULT_FAQ_PAGE } },
    );
    await ProjectFaq.bulkWrite(
        DEFAULT_FAQS.map((faq) => ({
            updateOne: {
                filter: { page: faq.page, question: faq.question },
                update: { $setOnInsert: faq },
                upsert: true,
            },
        })),
    );
}

module.exports = {
    DEFAULT_PROJECT_FAQS,
    PAYMENT_PROTECTION_FAQS,
    listAll,
    listActive,
    create,
    update,
    remove,
    seedDefaults,
};
