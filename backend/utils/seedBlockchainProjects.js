/**
 * Idempotent migration + seed for the Blockchain Technology domain.
 *
 * This script:
 *  - Creates the single `Blockchain Technology` category (id 16) if absent.
 *  - Hides the old purchased MINI01 Smart Home project with `is_active = 0`
 *    and clears its public domain slug. The row and all order/payment/
 *    invoice/download history are preserved.
 *  - Deactivates the old `mini-projects` category (id 14) without deleting it.
 *  - Inserts exactly four Blockchain Technology projects with explicit
 *    `domain_slug = 'blockchain-technology'`.
 *
 * Re-running the script never creates duplicates and never changes unrelated
 * categories or projects.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const CATEGORY = {
  id: 16,
  name: 'Blockchain Technology',
  slug: 'blockchain-technology',
  description: 'Distributed ledgers, smart contracts, decentralised applications, verifiable records and blockchain-based access control.',
  icon: 'Layers',
  display_order: 16
};

const OLD_PROJECT_TITLE = 'Smart Home Automation with Speech Recognition and Multi-Sensor Safety Warning';

const findCardImage = (key) => {
  try {
    if (!fs.existsSync(IMAGES_DIR)) {
      console.warn(`[seedBlockchainProjects] Images directory missing, skipping image for "${key}": ${IMAGES_DIR}`);
      return null;
    }
    const match = fs.readdirSync(IMAGES_DIR).find(
      (name) => name.startsWith(`card_image-block-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
    );
    if (!match) {
      console.warn(`[seedBlockchainProjects] Missing generated card image for "${key}" in ${IMAGES_DIR}; seeding without image.`);
      return null;
    }
    return `/uploads/images/${match}`;
  } catch (error) {
    console.warn(`[seedBlockchainProjects] Could not resolve image for "${key}": ${error.message}`);
    return null;
  }
};

const projects = [
  {
    code: 'BCT01',
    slug: 'blockchain-based-secure-digital-certificate-verification-system-bct01',
    title: 'Blockchain-Based Secure Digital Certificate Verification System',
    technology: 'Blockchain, Solidity, Ethereum, Web3.js, React, Node.js, MySQL',
    short: 'A tamper-proof academic certificate platform that issues digital certificates on Ethereum and lets institutions, students and employers verify authenticity instantly.',
    abstract: `Academic certificate fraud is a persistent problem: paper documents can be forged, centralised verification portals can be altered, and employers often have no reliable way to confirm the institution that issued a credential. This project implements a blockchain-based secure digital certificate verification system in which educational institutions issue certificates as immutable smart-contract records. Each certificate is assigned a unique identifier and a cryptographic hash of its document contents; the hash, issuer address, issue date and certificate status are written to an Ethereum smart contract. Students receive a shareable verification link, while employers and other verifiers enter the certificate ID or upload the document to compute its hash and compare it with the on-chain record. React provides separate institution, student and verifier interfaces; Node.js exposes certificate issuance, verification and audit APIs; Web3.js connects the application to the blockchain; and MySQL stores user accounts, institution profiles, issued-certificate metadata, verification requests and audit history. Role-based access ensures only approved institutions can issue or revoke credentials. The system demonstrates how immutable ledgers, hashing and smart contracts can prevent tampering while keeping verification fast and transparent.`,
    introduction: `A digital certificate is only useful if a third party can verify it independently. This system moves the source of truth from a single institutional database to an Ethereum smart contract. Institutions issue a certificate record, students share it, and employers verify the document hash against the chain without needing privileged access to the issuer's database.`,
    problem: `Traditional certificates are easy to duplicate and difficult to validate. Verification usually depends on contacting the issuing institution or trusting a central database that students and staff can sometimes modify. Manual verification is slow, paper records degrade over time, and there is no transparent audit trail showing when a credential was issued, changed or revoked.`,
    existing: `Colleges commonly issue PDF or printed certificates and maintain a private registry. Employers verify by emailing the registrar or checking a college portal. These processes are manual, depend on office availability, provide no cryptographic proof of document integrity and offer no shared trust boundary between institutions and verifiers.`,
    proposed: `The proposed platform uses a Solidity smart contract as the certificate registry. An authorised institution calls issueCertificate with a certificate ID, recipient identifier and document hash. The contract stores the issuer, timestamp and active status, and exposes verifyCertificate and revokeCertificate functions. The React client provides role-specific dashboards; Node.js handles authentication, file hashing, contract calls and MySQL persistence; Web3.js signs transactions and reads chain state. Verification computes the uploaded document's SHA-256 hash, reads the on-chain record and reports whether the certificate is authentic, active and issued by a recognised institution. Every issue, verification and revocation is logged in MySQL for auditing. The architecture separates identity, document handling, chain interaction and presentation so it can be extended to multiple institutions or certificate types.`,
    features: [
      'Institution, student and verifier role dashboards',
      'Smart-contract certificate issuance',
      'SHA-256 document fingerprinting',
      'One-click public certificate verification',
      'Tamper detection using on-chain hashes',
      'Certificate revocation and status tracking',
      'Issuer identity and authorisation checks',
      'Verification history and audit trail',
      'Shareable verification links',
      'React frontend with Web3.js integration',
      'Node.js REST API and MySQL persistence'
    ],
    modules: [
      'User Authentication and Role-Based Access Control',
      'Institution Registration and Approval Module',
      'Certificate Issue and Document Hash Generation',
      'Solidity Certificate Registry Smart Contract',
      'Web3.js Blockchain Interaction Service',
      'Student Certificate Wallet and Share Links',
      'Employer Verification Portal',
      'Tamper Detection and Status Check Engine',
      'Certificate Revocation Management',
      'Verification History and Audit Logging',
      'Node.js REST API and MySQL Data Layer',
      'React Responsive User Interface'
    ],
    software: 'Blockchain: Ethereum / Ganache or Sepolia testnet; Smart Contracts: Solidity and Hardhat or Truffle; Frontend: React 18, Web3.js, Tailwind CSS; Backend: Node.js, Express.js, JWT; Database: MySQL 8; Tools: MetaMask, VS Code, Postman, Git',
    hardware: 'PC or laptop with 8 GB RAM and internet access for testnet or local node connectivity; no specialist hardware required',
    image: 'certificate',
    price: 3499,
    original: 5499
  },
  {
    code: 'BCT02',
    slug: 'blockchain-based-supply-chain-tracking-and-transparency-system-bct02',
    title: 'Blockchain-Based Supply Chain Tracking & Transparency System',
    technology: 'Blockchain, Solidity, Ethereum, Smart Contracts, React, Node.js, MySQL',
    short: 'An end-to-end product traceability platform that records every manufacturing, shipping and retail handoff on an immutable blockchain ledger.',
    abstract: `Modern supply chains involve many independent organisations, so product origin, custody and condition data are spread across separate databases. When a recall or authenticity dispute occurs, reconciling those records is slow and error-prone. This project builds a blockchain-based supply chain tracking and transparency system where every product batch is registered on a smart contract and each custody transfer is written as an immutable event. Manufacturers create batches with metadata such as product name, batch number, production date and origin; distributors and retailers scan or enter the batch ID to accept shipments and record handoffs; customers enter a tracking code to see a verified product journey. Solidity contracts enforce role permissions and prevent unauthorised actors from writing transfer records. A Node.js API validates requests, stores off-chain reference data and audit metadata in MySQL, and submits or reads blockchain transactions through Web3. React dashboards provide role-specific views: batch creation for manufacturers, shipment updates for distributors, receiving and sale confirmation for retailers, and an authenticity timeline for customers. Event notifications and analytics highlight delayed shipments, incomplete records and suspicious transfers. The result is a transparent, auditable and tamper-resistant record of product movement from manufacturing to delivery.`,
    introduction: `Consumers increasingly want proof of where a product came from and how it moved. This system gives each batch a blockchain-backed identity. Every organisation that handles the product adds a signed event, creating a shared history that no single participant can silently rewrite.`,
    problem: `Supply-chain records are normally held in separate ERP systems with incompatible formats. Participants can backdate entries, omit events or alter status after a problem occurs. Customers have no trustworthy way to distinguish genuine products from counterfeits, and recalls take days because the affected batches cannot be traced quickly.`,
    existing: `Barcodes and central track-and-trace portals record movement, but the operator controls the database and can modify history. Paper delivery notes and spreadsheet logs are common, creating gaps and inconsistencies. Even when events exist, they are rarely visible to the final customer in a simple, verifiable form.`,
    proposed: `The proposed system defines a Solidity supply-chain contract with role management, batch registration and transferEvent recording. Each batch receives a unique on-chain identifier and an immutable list of events containing actor, timestamp, location reference and status. Node.js validates each API request, checks permissions, writes reference details to MySQL and sends the event to the contract. React dashboards are tailored to manufacturer, distributor, retailer and customer roles, with QR-style batch lookup and a chronological tracking timeline. The API also exposes analytics such as event counts, transfer duration and missing-handoff alerts. Because the ledger is shared and append-only, all participants see the same history and customers can verify the final record without trusting a single company's database.`,
    features: [
      'Manufacturer batch registration on blockchain',
      'Immutable product handoff event log',
      'Role-based manufacturer, distributor, retailer and customer views',
      'Batch tracking by code or QR reference',
      'Shipment status and custody timeline',
      'Smart-contract permission enforcement',
      'Counterfeit detection through verified origin records',
      'Delayed shipment and missing-handoff alerts',
      'Node.js API with MySQL reference storage',
      'React dashboards and customer tracking page',
      'Supply-chain event analytics'
    ],
    modules: [
      'User Authentication and Organisation Role Management',
      'Product Batch Registration Module',
      'Solidity Supply Chain Tracking Smart Contract',
      'Custody Transfer and Shipment Event Recorder',
      'Blockchain Event Synchronisation Service',
      'QR / Batch Code Lookup Module',
      'Manufacturer Dashboard',
      'Distributor and Retailer Handoff Dashboards',
      'Customer Authenticity and Timeline View',
      'Alert, Analytics and Recall Support Module',
      'Node.js REST API and MySQL Data Layer',
      'React Responsive User Interface'
    ],
    software: 'Blockchain: Ethereum / Ganache or Sepolia testnet; Smart Contracts: Solidity and Hardhat; Frontend: React 18, Web3.js, Chart.js or Recharts; Backend: Node.js, Express.js, JWT; Database: MySQL 8; Tools: MetaMask, VS Code, Postman, Git',
    hardware: 'PC or laptop with 8 GB RAM; barcode/QR scanner optional for lab demonstration; internet access for testnet connectivity',
    image: 'supply-chain',
    price: 3599,
    original: 5699
  },
  {
    code: 'BCT03',
    slug: 'decentralized-voting-and-election-management-system-using-blockchain-bct03',
    title: 'Decentralized Voting & Election Management System Using Blockchain',
    technology: 'Blockchain, Solidity, Ethereum, Smart Contracts, Web3.js, React, Node.js',
    short: 'A transparent electronic voting platform that records each vote through a smart contract, prevents duplicate voting and publishes verifiable results.',
    abstract: `Electronic voting systems often ask citizens to trust a central server and a small group of administrators. That trust model leaves room for altered vote records, duplicate ballots and opaque counting. This project implements a decentralised voting and election management system in which voter registration, election configuration, vote casting and vote counting are governed by Solidity smart contracts on Ethereum. Each verified voter is registered once by an election authority. During an active election period, the voter submits a choice through a React interface; the contract checks that the address is eligible, that the election is open and that the address has not already voted, then records the encrypted or hashed ballot and emits a vote event. Duplicate voting is rejected at contract level, and the immutable event log allows anyone to audit the number of ballots cast. Node.js provides supporting APIs for voter onboarding, election metadata, candidate details, notification records and result caching, while Web3.js connects the frontend and backend to the chain. An admin dashboard manages elections, candidate lists and voter status; a voter portal provides ballot submission and confirmation; and a public results view visualises live counts with the underlying transaction references. The system demonstrates how blockchain can provide transparency, integrity and auditability in an election workflow while preserving voter privacy.`,
    introduction: `A trustworthy election needs three properties: each eligible voter votes once, every valid vote is recorded without alteration, and anyone can audit the count. This project moves ballot recording and duplicate-vote prevention into a smart contract so the rules are enforced by code and visible on a shared ledger.`,
    problem: `Centralised e-voting databases can be modified by privileged users, and voters receive little proof that their ballot was recorded correctly. Duplicate registrations and double voting are difficult to detect after the fact. Counting is often opaque, and publishing only final totals makes independent verification impossible.`,
    existing: `Conventional online voting systems store ballots in a private database and depend on administrators to declare results. Paper systems are transparent to observers but slow to count and vulnerable to ballot handling errors. Neither approach gives each voter a verifiable transaction reference or a shared immutable record of valid ballots.`,
    proposed: `The proposed system has three layers. A Solidity contract manages election creation, candidate registration, voter whitelisting, one-vote-per-address enforcement, ballot recording and result queries. A Node.js API handles identity verification support, election and candidate metadata, audit records and serving the React application. Web3.js connects both frontend and backend to the blockchain. The React interface includes an election authority dashboard, a voter portal with wallet connection and ballot confirmation, and a public results page with candidate-wise counts and transaction references. Election timestamps and status changes are recorded on-chain, and all vote events remain auditable without revealing voter identity through the public results view. Role checks and contract-level guards prevent unregistered voting, duplicate ballots and changes outside the election window.`,
    features: [
      'Election creation and candidate management',
      'Verified voter registration and whitelisting',
      'One voter, one vote enforcement in smart contract',
      'Secure ballot submission through Web3.js',
      'Immutable on-chain vote event log',
      'Automatic vote counting and result visualisation',
      'Election start and end time controls',
      'Voter confirmation receipt with transaction reference',
      'Duplicate-vote and unauthorised-voter rejection',
      'Admin, voter and public results dashboards',
      'Transparent audit trail'
    ],
    modules: [
      'Election Authority Authentication and Role Control',
      'Election Configuration and Candidate Registration',
      'Voter Verification and Whitelist Management',
      'Solidity Voting Smart Contract',
      'Wallet Connection and Web3.js Vote Submission',
      'Duplicate Vote and Eligibility Guard Module',
      'Ballot Hashing and On-chain Event Recording',
      'Vote Counting and Result Query Module',
      'Public Results and Transaction Audit Dashboard',
      'Notification and Audit Record Service',
      'Node.js Supporting API',
      'React Responsive Election Portal'
    ],
    software: 'Blockchain: Ethereum / Ganache or Sepolia testnet; Smart Contracts: Solidity and Hardhat; Frontend: React 18, Web3.js, Chart.js or Recharts; Backend: Node.js and Express.js; Wallet: MetaMask; Tools: VS Code, Postman, Git',
    hardware: 'PC or laptop with 8 GB RAM and internet access for wallet/testnet connectivity; no specialist hardware required',
    image: 'voting',
    price: 3699,
    original: 5799
  },
  {
    code: 'BCT04',
    slug: 'blockchain-based-decentralized-data-sharing-and-access-control-system-bct04',
    title: 'Blockchain-Based Decentralized Data Sharing & Access Control System',
    technology: 'Blockchain, Solidity, Ethereum, IPFS, Web3, React, Node.js, MySQL',
    short: 'A secure file-sharing platform with IPFS storage, blockchain-based permissions, integrity verification and transparent access logs.',
    abstract: `Centralised file-sharing services require users to trust the provider with both files and access logs. The provider can read metadata, change permissions or lose the hosting record. This project implements a decentralised data sharing and access control system in which file content is stored on IPFS and permission decisions are governed by an Ethereum smart contract. When a user uploads a file, the client encrypts it, stores the ciphertext on IPFS and receives a content identifier (CID). A SHA-256 hash of the encrypted content, the CID, the owner address and sharing metadata are recorded through a Solidity contract. The owner grants time-limited or revocable access to another address; the contract checks permissions before an access event is allowed and writes every request, grant, denial and revocation to an immutable audit log. Node.js provides user authentication, file metadata storage in MySQL, encryption-key handling workflows and IPFS pinning services, while React presents upload, shared-files, permission-management, access-log and integrity-check screens. A recipient requests access, the contract validates the permission, and the application retrieves the approved CID from IPFS and verifies its hash before display or download. The project demonstrates decentralised storage, permissioned sharing, cryptographic integrity checks and transparent auditing without relying on a single central file server.`,
    introduction: `Secure sharing needs both confidentiality and accountability. This system keeps encrypted file bytes on IPFS and places access rules and audit events on a blockchain. Owners decide who may access a record, and every decision remains verifiable.`,
    problem: `Traditional cloud drives give the service operator control over files and logs. Permissions can be changed silently, file integrity is rarely verified by recipients, and there is no shared audit trail that an owner and recipient can both trust. Losing a central index can also make shared files unrecoverable.`,
    existing: `Users rely on email attachments, consumer cloud drives or private document portals. Attachments have no access control after sending; cloud drives depend on provider-managed permissions; and audit logs are hidden inside the provider's system. Integrity checks and revocation are manual or unavailable.`,
    proposed: `The proposed platform uses IPFS for encrypted content-addressed storage and a Solidity contract for access control. Upload computes a hash, pins the encrypted file to IPFS and records the CID and hash on-chain. Owners call grantAccess with a recipient address and expiry, and revokeAccess when needed. The contract validates each request, emits access events and prevents unauthorised reads. Node.js handles authentication, file metadata in MySQL, key-wrapping workflows and IPFS node communication. React screens support upload, my-files, shared-with-me, permission management, integrity verification and access audit views. Before rendering a file, the client recomputes the hash from the retrieved content and compares it with the on-chain value. The separation of encrypted storage, permission logic, metadata and presentation makes the system extensible to academic records, research documents and personal data sharing.`,
    features: [
      'Encrypted file upload to IPFS',
      'Content identifier and hash registration on blockchain',
      'Permission-based file sharing',
      'Time-limited and revocable access grants',
      'Blockchain-based access request and decision logs',
      'Recipient integrity verification before download',
      'Owner permission-management dashboard',
      'Shared-files and access-history views',
      'Smart-contract access control enforcement',
      'Node.js API with IPFS pinning support',
      'React frontend and MySQL metadata storage'
    ],
    modules: [
      'User Authentication and Identity Management',
      'Client-Side File Encryption and Hash Generation',
      'IPFS Upload, Pinning and Retrieval Service',
      'Solidity Access Control and Audit Smart Contract',
      'Web3.js Permission Grant and Revocation Module',
      'Access Request Validation Engine',
      'Integrity Verification Module',
      'File Metadata Storage in MySQL',
      'Owner Dashboard for Files and Permissions',
      'Recipient Shared Files Dashboard',
      'Immutable Access Log and Audit Viewer',
      'Node.js REST API and React Responsive Interface'
    ],
    software: 'Blockchain: Ethereum / Ganache or Sepolia testnet; Smart Contracts: Solidity and Hardhat; Storage: IPFS (Kubo or Pinata); Frontend: React 18, Web3.js; Backend: Node.js, Express.js, JWT; Database: MySQL 8; Tools: MetaMask, VS Code, Postman, Git',
    hardware: 'PC or laptop with 8 GB RAM and internet access for IPFS and testnet connectivity; no specialist hardware required',
    image: 'data-sharing',
    price: 3799,
    original: 5999
  }
];

const insertSql = `
  INSERT INTO projects (
    project_code, title, slug, category_id, domain_slug, technology, ieee_year,
    price, original_price, short_description, abstract, introduction,
    problem_statement, existing_system, proposed_system, modules,
    key_features, software_requirements, hardware_requirements,
    demo_video_url, base_paper_url, image_url, is_featured, is_active
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)
`;

async function seedBlockchainProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;
  let oldProjectHidden = false;
  let oldCategoryDeactivated = false;

  try {
    await connection.beginTransaction();

    const [byNameOrSlug] = await connection.execute(
      'SELECT id, name, slug FROM categories WHERE name = ? OR slug = ?',
      [CATEGORY.name, CATEGORY.slug]
    );
    if (byNameOrSlug.some((row) => Number(row.id) !== CATEGORY.id)) {
      throw new Error('Blockchain Technology already exists with a different category id; refusing to create a duplicate.');
    }

    const [byId] = await connection.execute('SELECT id, name, slug FROM categories WHERE id = ?', [CATEGORY.id]);
    if (byId.length === 0) {
      await connection.execute(`
        INSERT INTO categories (id, name, slug, description, icon, display_order, is_active)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `, [CATEGORY.id, CATEGORY.name, CATEGORY.slug, CATEGORY.description, CATEGORY.icon, CATEGORY.display_order]);
    } else if (byId[0].slug !== CATEGORY.slug || byId[0].name !== CATEGORY.name) {
      throw new Error(`Category id ${CATEGORY.id} is occupied by "${byId[0].name}" (${byId[0].slug}); refusing to overwrite it.`);
    }

    const [categoryCheck] = await connection.execute(
      'SELECT id, name, slug, is_active FROM categories WHERE id = ?',
      [CATEGORY.id]
    );
    if (categoryCheck.length === 0 || categoryCheck[0].slug !== CATEGORY.slug) {
      throw new Error(`Blockchain category id ${CATEGORY.id} was not available inside the seed transaction.`);
    }
    console.log(`✓ Category ready: ${categoryCheck[0].id} — ${categoryCheck[0].name}`);

    // Preserve the purchased row and its history; only remove it from the
    // public catalogue by clearing its domain and published visibility.
    const [oldProject] = await connection.execute(
      'SELECT id, project_code, title, is_active, domain_slug FROM projects WHERE project_code = ? OR title = ? LIMIT 1',
      ['MINI01', OLD_PROJECT_TITLE]
    );
    if (oldProject.length > 0) {
      await connection.execute(
        'UPDATE projects SET is_active = 0, domain_slug = NULL WHERE id = ?',
        [oldProject[0].id]
      );
      oldProjectHidden = true;
    }

    // Keep the historical Mini Projects category row for relational integrity,
    // but stop exposing it in category lists.
    const [oldCategory] = await connection.execute(
      'UPDATE categories SET is_active = 0 WHERE id = 14 AND slug = ?',
      ['mini-projects']
    );
    oldCategoryDeactivated = oldCategory.affectedRows > 0;

    for (const project of projects) {
      const [existing] = await connection.execute(
        'SELECT id FROM projects WHERE project_code = ? OR slug = ? OR title = ? LIMIT 1',
        [project.code, project.slug, project.title]
      );

      if (existing.length > 0) {
        skipped += 1;
        console.log(`↷ Skipped ${project.code} — code, slug or title already exists.`);
        // eslint-disable-next-line no-continue
        continue;
      }

      const imageUrl = findCardImage(project.image);

      await connection.execute(insertSql, [
        project.code,
        project.title,
        project.slug,
        CATEGORY.id,
        CATEGORY.slug,
        project.technology,
        2026,
        project.price,
        project.original,
        project.short,
        project.abstract,
        project.introduction,
        project.problem,
        project.existing,
        project.proposed,
        JSON.stringify(project.modules),
        JSON.stringify(project.features),
        project.software,
        project.hardware,
        '',
        '',
        imageUrl
      ]);

      inserted += 1;
      console.log(`+ Inserted ${project.code} — ${project.title}`);
    }

    await connection.commit();
    console.log(
      `\nBlockchain seed complete: ${inserted} inserted, ${skipped} skipped, ` +
      `old project ${oldProjectHidden ? 'hidden' : 'not found'}, ` +
      `old category ${oldCategoryDeactivated ? 'deactivated' : 'already inactive'}.`
    );
    return { inserted, skipped, oldProjectHidden, oldCategoryDeactivated };
  } catch (error) {
    await connection.rollback();
    console.error('Blockchain seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedBlockchainProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedBlockchainProjects, projects, CATEGORY };
