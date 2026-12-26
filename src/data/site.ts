export { EMAIL } from "../../shared/contact";

export const CALL_URL = "https://cal.com/umutsatir";

/** Blog links (header, phone menu). Set to true when the first post is live. */
export const SHOW_BLOG = false;

/** The CV button appears once public/cv.pdf exists (checked at build / dev-server start, see vite.config.ts). */
export const CV_URL = __HAS_CV__ ? "/cv.pdf" : null;

export type AboutWord = { t: string; bg: string; pre: string; after: string; d: string };

export const aboutWords: AboutWord[] = [
  { t: "blockchain", bg: "#b9defa", pre: "I'm Umut Satır, a ", after: " &", d: "Smart contracts in Solidity, ZK circuits in Noir, shipped to mainnet and testnets. I care about the boring parts: state, ordering, failure modes." },
  { t: "fullstack", bg: "#b5efcf", pre: " ", after: "", d: "Node, TypeScript, FastAPI and React. Backend-heavy by habit, but I build the whole thing so the product works end to end." },
  { t: "node101", bg: "#ffe680", pre: " engineer at ", after: "", d: "Software engineer since 2025, building zero-knowledge and blockchain products close to the infrastructure layer." },
  { t: "ETHIstanbul", bg: "#ffc7a1", pre: ". I won the RISE Chain track at ", after: "", d: "First place in the RISE Chain track at ETHIstanbul 2025 with Cryptle, an on-chain Wordle with ETH staking, built with a team of five." },
  { t: "ZK systems", bg: "#e4d9ff", pre: ", built ", after: "", d: "A capstone system with eligibility proven by a ZK-SNARK Merkle proof, because elections deserve secret ballots. 31 passing tests." },
  { t: "GTU Blockchain", bg: "#b5efcf", pre: " and co-founded ", after: ".", d: "Co-founded the community in 2022, led the software committee and served on the board." },
  { t: "XON", bg: "#b9defa", pre: " Before that, ", after: ": PHP, databases and APIs at scale.", d: "Over a year of PHP backend work: database design, API architecture and large-scale system design for corporate projects. The foundation for everything on-chain." },
];

/** The scrolling band under the hero. */
export const marquee = ["RISE Chain track 1st place at ETHIstanbul 2025", "ETHGlobal Cannes 2026", "node101", "co-founded GTU Blockchain"];

export const kv = [
  { k: "status", v: "online · Istanbul, TR · UTC+3" },
  { k: "education", v: "BSc Computer Engineering · GTU, class of 2027" },
  { k: "languages", v: "Turkish native · English fluent" },
  { k: "response", v: "< 24h, usually < 2h" },
];

// One tag + colour per kind of entry, so the same kind always looks the same.
const kinds = {
  work: { tag: "Work", tagBg: "#b9defa" },
  community: { tag: "Community", tagBg: "#b5efcf" },
  winner: { tag: "★ Winner", tagBg: "#ffe680" },
  certified: { tag: "Certified", tagBg: "#e4d9ff" },
} as const;

export const timeline = [
  { year: "2025 – now", title: "Software Engineer @ node101", desc: "Zero-knowledge and blockchain products, mostly on the backend.", points: [
    "ZK circuits, verification flows and the services that keep them running.",
    "Validatier, built with Cosmos Labs: a public indexer that tracks where Cosmos Hub validators send their rewards.",
    "For Validatier, synced every Cosmos Hub block into a custom minimal archive, so it runs without a full state archive node.",
  ], ...kinds.work },
  { year: "2025", title: "ETHIstanbul · RISE Chain track, 1st place", desc: "Won the RISE Chain track with Cryptle, an on-chain Wordle with ETH staking, built with a five-person team.", ...kinds.winner },
  { year: "2025", title: "Zero-knowledge certifications", desc: "Fundamentals of Zero-Knowledge Proofs (Cyfrin Updraft, 2025) and zkApp Developer (Mina Protocol Mesa Trailblazers, 2026).", ...kinds.certified },
  { year: "2024", title: "Software Developer @ XON", desc: "PHP backend: database design, API architecture, and large-scale system design for corporate projects.", ...kinds.work },
  { year: "2024", title: "Full Stack Developer @ ITU Blockchain", desc: "Built Web3 apps in the development committee: smart contract integrations and blockchain-based platforms.", ...kinds.community },
  { year: "2022", title: "Co-founded GTU Blockchain", desc: "Built the community from scratch, led the software committee and served on the board until 2026.", ...kinds.community },
].map((e): typeof e & { bg: string; points?: string[] } => ({ ...e, bg: "#fff" }));

export const links = [
  { label: "GitHub", href: "https://github.com/umutsatir" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/umutsatir" },
  { label: "X · @umut_satir", href: "https://twitter.com/umut_satir" },
  { label: "Telegram", href: "https://t.me/umutsatir" },
];

export const navTabs = [
  ["about", "About"],
  ["work", "Work"],
  ["experience", "Experience"],
  ["contact", "Contact"],
] as const;
