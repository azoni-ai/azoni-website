export const profile = {
  name: "Charlton Smith",
  photo: "/images/charlton-linkedin.jpg",
  businessName: "Azoni",
  title: "Principal AI engineer",
  degree: "M.S. Software Engineering",
  location: "Seattle area, WA",
  email: "charlton@azoni.ai",
  tagline: "Principal engineering · Applied AI",
  bio: `I'm Charlton Smith. I build and run AI products and the infrastructure behind them. I spent my college weekends at hackathons, co-founded OLI Fitness, and worked at T-Mobile and Capital One. Over the last few years I've gone deep into AI, building and running my own products alongside my current work as a principal software engineer for a client.`,
  // A one-paragraph summary. /resume shows the PDF resume rather than this.
  summary: `I build and run AI products and the infrastructure behind them. I work with a client as a principal software engineer with a strong focus on AI, and I build and operate my own products, including AI agents, retrieval systems and web applications. Earlier, I built internal tools at T-Mobile, developed test automation at Capital One and co-founded OLI Fitness.`,
  // Surfaced as the "Now ·" pill in the home hero. Falls back to the latest
  // Scribe blog post if not set. Keep it short, one sentence max.
  currentlyBuilding: "AI software for a client, plus the products and agents I run through Azoni.",
  links: {
    github: "https://github.com/azoni",
    linkedin: "https://www.linkedin.com/in/charltonsmith",
    twitter: "https://x.com/azonitcg",
    resume: "/CharltonResume.pdf"
  }
};

export const skills = {
  languages: ["Python", "TypeScript", "JavaScript", "Java", "SQL", "C#"],
  frontend: ["React", "Next.js", "HTML", "CSS"],
  backend: ["Node.js", "Django", "FastAPI", "REST APIs", "Microservices"],
  ai: ["OpenAI APIs", "Claude API", "LLM Agents", "Computer Vision"],
  cloud: ["AWS Lambda", "EC2", "S3", "Docker", "CI/CD"],
  databases: ["PostgreSQL", "MongoDB", "Redis", "MySQL", "Firebase"],
  web3: ["Ethereum", "Smart Contracts", "OpenSea SDK", "Etherscan API"]
};

export const skillLabels = {
  languages: "Languages",
  frontend: "Frontend",
  backend: "Backend",
  ai: "AI",
  cloud: "Cloud",
  databases: "Databases",
  web3: "Web3"
};

// The one source for About's experience list (/resume shows the PDF resume).
// kind: 'role' is an employer or engagement; 'project' is something I built and ran myself.
// summary is the one-paragraph version About shows. highlights (like skills
// below) are kept as source text and are not shown on any page.
export const experience = [
  {
    id: "principal",
    kind: "role",
    title: "Principal Software Engineer",
    company: "Independent consulting",
    period: "Current",
    type: "AI & software engineering",
    summary: "I work with a client as a principal software engineer, with a strong focus on AI.",
    highlights: [
      "Working with a client as a principal software engineer with a strong focus on AI"
    ]
  },
  {
    id: "independent-products",
    kind: "role",
    title: "Independent Software Engineer",
    company: "My own products",
    period: "Nov 2023 – Present",
    type: "AI & full-stack",
    summary: "I build and operate my own products, including AI assistants, retrieval systems and web applications.",
    highlights: [
      "Build and operate AI and full-stack products (Firebase, FastAPI, Netlify, Render)",
      "Built EmbedRoute, a shared API for embedding providers and a lab for comparing models",
      "Run autonomous agents (Conductor, Scribe) with per-call cost and error logging"
    ],
    links: [{ label: "See the products", to: "/projects" }]
  },
  {
    id: "capital-one",
    kind: "role",
    title: "Senior Software Engineer",
    company: "Capital One",
    period: "Nov 2022 – Nov 2023",
    summary: "I maintained the automated tests for the emails Capital One sends its customers: test definitions in S3, Python microservices on AWS Lambda to run them, results in CloudWatch, and a Slack or email alert for every failure. I designed the JSON schemas behind the tests and mentored an intern who shipped a test automation tool for the team.",
    highlights: [
      "Developed Python microservices for test automation on AWS Lambda and S3",
      "Mentored an intern who shipped a test automation tool for the team"
    ]
  },
  {
    id: "dustbunny",
    kind: "project",
    title: "Founder",
    company: "Dustbunny",
    period: "Sep 2021 – Jun 2022",
    summary: "An NFT bidding bot I founded and ran across 50 machines, coordinated through Redis, handling about 2,500 requests a minute. When the NFT market cooled, I shut it down.",
    highlights: [
      "Built and ran a distributed NFT bidding bot across 50 machines, coordinated through Redis",
      "Handled about 2,500 requests per minute, with floor polling, Redis caching and kill-switches for runaway bids",
      "Adapted the bidding strategy daily as other bots changed their patterns"
    ],
    links: [{ label: "Project notes", to: "/projects/dustbunny" }]
  },
  {
    id: "t-mobile",
    kind: "role",
    title: "Software Engineer II",
    company: "T-Mobile",
    period: "Jun 2018 – Apr 2022",
    summary: "I built an internal automation platform that brought four or five tools used by the network operations teams into one, and cut a team’s manual workload by about 80%. Along the way I split its Python/Django application into services, moved the frontend to Angular and wrote the GitLab CI/CD pipelines.",
    highlights: [
      "Built an internal automation application that reduced a team’s manual workload by about 80%",
      "Designed a Python/Django backend with microservices",
      "Migrated the frontend from Django templates to Angular"
    ]
  },
  {
    id: "oli-fitness",
    kind: "role",
    title: "Co-Founder",
    company: "OLI Fitness",
    period: "Sep 2016 – Mar 2018",
    summary: "I co-founded OLI Fitness as a student at UW Tacoma. Our Kinect software tracked 25 joints and flagged risky form as people lifted. We published an extended abstract at ACM CHI 2017, took third place in UW Tacoma’s VIBE Business Plan Competition, and were one of 10 startups TechCrunch chose for its Seattle pitch-off.",
    highlights: [
      "Co-founded a computer vision startup from a September 2016 hackathon team",
      "Co-authored an extended abstract at ACM CHI 2017",
      "Third place, UW Tacoma VIBE Business Plan Competition 2017"
    ],
    links: [
      { label: "CHI 2017 extended abstract", href: "https://dl.acm.org/doi/abs/10.1145/3027063.3048429" },
      { label: "Project notes", to: "/projects/oli-fitness" }
    ]
  }
];

export const education = [
  {
    degree: "M.S. Software Engineering",
    school: "Colorado Technical University",
    year: "2021",
    note: "Completed while working full-time at T-Mobile"
  },
  {
    degree: "B.S. Computer Science",
    school: "University of Washington Tacoma",
    year: "2017",
    note: "Graduated with honors · Teaching assistant · President, Huscii Coding Club"
  }
];

export const awards = [
  { title: "1st Place", event: "T-Mobile Big Data Hackathon", description: "HashMaps, an auto-hashtag tool", link: { label: "Project notes", to: "/projects/hashmaps" } },
  { title: "Finalist", event: "T-Mobile IoT Hackathon", description: "Presented at Seattle Interactive Conference" },
  { title: "Published", event: "ACM CHI 2017", description: "Extended abstract on OLI Fitness's computer vision for exercise", link: { label: "Read the paper", href: "https://dl.acm.org/doi/abs/10.1145/3027063.3048429" } },
  { title: "3rd Place", event: "UW Tacoma VIBE Business Plan Competition 2017", description: "OLI Fitness, $2,000", link: { label: "Project notes", to: "/projects/oli-fitness" } },
  { title: "Head Organizer", event: "Global AI Hackathon Seattle 2017", description: "Coordinated sponsors and judges" }
];
