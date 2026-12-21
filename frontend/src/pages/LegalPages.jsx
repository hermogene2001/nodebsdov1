import React from 'react';
import { Link, useParams } from 'react-router-dom';

const operatorNote = 'BSDO Sale is the public-facing name shown on this site. The owner name, registered business name and number, registration place, physical Rwanda address, telephone, after-sales contact, support email, and consumer complaint officer details have not been provided. Add these details and the complaint procedure before operating in Rwanda. Confirm which disclosures apply to the marketplace and its sellers.';

const pages = {
  privacy: {
    title: 'Privacy policy',
    sections: [
      ['Who operates this service', operatorNote],
      ['Rwanda data protection', 'The site is built for the Rwanda market. The operator must confirm its obligations under Rwanda Law No. 058/2021 relating to the protection of personal data and privacy, including any required registration, safeguards, transfer rules, and rights request process. This draft does not establish compliance.'],
      ['Information we collect', 'When you create an account, we collect the name, email address, password (stored as a hash by the service), role, and optional seller or delivery details you submit. Orders, cart items, inquiries, seller listings, and live-stream activity are processed to operate the marketplace. We retain the notice versions and timestamps acknowledged at account creation, order placement, inquiry submission, and product listing. Do not put sensitive personal information in product descriptions or messages.'],
      ['How we use information', 'We use information to provide accounts, process orders and inquiries, support sellers, prevent abuse, maintain security, and meet recordkeeping duties that apply to the operator. We do not currently run an advertising or analytics tracker.'],
      ['Sharing and service providers', 'Information is available to the seller and buyer as needed to handle an order or inquiry. The site also relies on hosting, database, and payment services configured by the operator; their identities and locations must be disclosed here before launch. Product photos may be delivered from an address supplied with a seller listing, which can cause your browser to contact that host. We do not sell personal information.'],
      ['Retention and your choices', 'Account and transaction records may be retained while needed to provide the service, resolve disputes, and meet legal duties. Contact the operator to request access, correction, or deletion. Some records may need to be retained where law requires it. Add a monitored contact address before launch.'],
      ['Security and children', 'The operator uses technical safeguards, but no internet service can promise absolute security. The operator must confirm the age and parental consent rules for each market served and publish the applicable notice.'],
      ['Changes', 'The operator may update this notice. The current version and its effective date should be published here whenever it changes.']
    ]
  },
  terms: {
    title: 'Terms & conditions',
    sections: [
      ['Operator details', operatorNote],
      ['Rwanda e-commerce requirements', 'Rwanda Law No. 011/2026 relating to competition and consumer protection addresses e-commerce enterprises and online intermediaries. The law requires an enterprise wishing to engage in e-commerce or provide online intermediary services to apply in writing to the regulator for the corresponding licence. Confirm the correct classification and complete licensing before trading. The law also sets marketplace disclosure, transaction, consent-recording, and complaint-response duties; publish the required operator and seller details and implement the required complaint workflow.'],
      ['Marketplace role', 'BSDO Sale provides an online marketplace for independent sellers. Sellers are responsible for the accuracy, legality, condition, pricing, availability, and fulfilment of their listings. Seller profile and contact disclosures required by local law are not yet collected or displayed; complete those fields before trading. Buyers should check listing details and seller responses before ordering. The operator must clarify whether it is also the seller or payment recipient for any transaction.'],
      ['Accounts and conduct', 'Provide accurate account information, keep your credentials private, and use the service lawfully. Do not post unlawful, misleading, infringing, unsafe, or abusive content. The operator may restrict access to investigate abuse or protect users, subject to applicable law.'],
      ['Orders and payments', 'Prices are shown in RWF unless stated otherwise. An order request is not a guarantee of acceptance or availability. Before confirming an order, the interface must show the total price including transport, taxes, and foreseeable fees; applicable refund and return terms; delivery and payment terms; product details; and complaint contacts. The current app does not collect or display a complete set of operator or seller disclosures, delivery fees, taxes, or support contacts. Complete these before trading.'],
      ['Listings and intellectual property', 'Sellers retain rights in content they own and grant the operator permission to display it to operate and promote the marketplace. Upload only material you own or are authorized to use, and do not make false or unsupported product, safety, health, origin, or performance claims.'],
      ['Disputes and applicable law', 'Contact the operator first about a marketplace issue. Governing law, dispute venue, consumer rights, and any mandatory protections depend on the relevant locations and cannot be finalized until the operator confirms its legal entity and markets served. Nothing here limits rights that cannot legally be waived.'],
      ['Service and changes', 'The service is provided as available. To the extent permitted by applicable law, the operator is not responsible for independent seller content or conduct. These draft terms need review and completion for the operator’s actual business model and local law.']
    ]
  },
  cookies: {
    title: 'Cookie policy',
    sections: [
      ['Current storage', 'This app currently stores the login token and cookie-consent choice in browser local storage. The app does not currently set analytics or advertising cookies, and no third-party analytics script is enabled.'],
      ['Necessary storage', 'Login storage is needed to keep you signed in and use account features. The consent choice stores your current preference only; it does not enable tracking. If optional analytics are added, the operator must update this notice and ask again before tracking. You can clear browser storage in your browser settings; doing so may sign you out.'],
      ['Analytics and embedded content', 'We do not currently use analytics tracking or third-party embedded media. If those are added, this notice and the consent choices must be updated before they are enabled, including details of providers and data transfers.'],
      ['Manage your choice', 'Use Cookie settings in the footer to reopen the consent panel. No analytics currently run, even if you select the analytics preference.']
    ]
  },
  refunds: {
    title: 'Refund & cancellation policy',
    sections: [
      ['Rwanda distance purchases', 'For applicable Rwanda transactions, Law No. 011/2026 provides a right to cancel a distance contract within seven days from receipt of the good or service; the consumer bears the related return costs. If payment was made before withdrawal, the law provides for a refund within 15 days of withdrawal. Statutory exceptions and other applicable rights may apply. Have counsel confirm how these rules apply to this marketplace and each product or service.'],
      ['Refunds for defective or incorrect goods', 'Rwanda Law No. 011/2026 also provides consumer remedies where goods are damaged, defective, different from what was ordered, do not work as advertised, or are unfit for their intended purpose. The operator must publish the actual contact, return process, payment method, and delivery terms and honor any applicable statutory rights.'],
      ['Draft policy; operator action required', 'The actual seller/payment workflow, product-specific exceptions, and return handling have not been supplied. Complete this policy to match the real process before accepting orders.'],
      ['Before placing an order', 'Check the seller’s listing and ask questions through the inquiry feature. Confirm the delivery method, total cost, and return arrangements with the seller before payment.'],
      ['If something goes wrong', 'For an incorrect, damaged, missing, or undelivered order, contact the seller through the marketplace and provide the order details. The operator should publish a staffed support contact and response process here. Applicable statutory rights still apply.'],
      ['Refunds', 'State who authorizes refunds, which payment method is used, expected processing times, cancellation deadlines, and any lawful exceptions here. No specific refund timeline is promised until the operator sets and verifies one.']
    ]
  },
  accessibility: {
    title: 'Accessibility',
    sections: [
      ['Our approach', 'We aim to make BSDO Sale usable with a keyboard, screen reader, and browser zoom. Product images use listing names as their text alternatives. The service is being improved over time and has not been independently audited against an accessibility standard.'],
      ['Need help?', 'If you cannot use a feature or need information in another format, contact the operator. A monitored accessibility/support contact must be added before launch.']
    ]
  }
};

export default function LegalPages() {
  const { kind } = useParams();
  const page = pages[kind];
  if (!page) return <div className="container narrow"><h1>Policy not found</h1><Link to="/">Return to the marketplace</Link></div>;
  return <article className="container legal-page">
    <p className="eyebrow">BSDO SALE · DRAFT FOR OPERATOR REVIEW</p>
    <h1>{page.title}</h1>
    <p className="legal-effective">Draft published 19 December 2026. These notices are operational drafts, not a guarantee of legal compliance. Complete the highlighted business-specific details and have the policies reviewed for the locations where you operate and sell.</p>
    {page.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    {['terms', 'refunds'].includes(kind) && <p className="legal-source">Official source: <a href="https://www.minicom.gov.rw/fileadmin/user_upload/Minicom/Publications/Laws/Consumer_Protection/OG_n___Special_of_04.03.2026__Ihiganwa_mu_bucuruzi_no_kurengera_umuguzi.pdf" target="_blank" rel="noreferrer">Rwanda Law No. 011/2026, Ministry of Trade</a>.</p>}
    {kind === 'privacy' && <p className="legal-source">Official source: <a href="https://www.risa.gov.rw/fileadmin/user_upload/RISA/Publications/2.Laws/Law_relating_to_the_protection_of_personal_data_and_privacy.pdf" target="_blank" rel="noreferrer">Rwanda Law No. 058/2021 on personal data and privacy</a>.</p>}
    <p className="legal-back"><Link to="/">Back to marketplace</Link></p>
  </article>;
}
