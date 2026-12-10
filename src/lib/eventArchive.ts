export type ArchiveEvent = {
  slug: string;
  title: string;
  date: string;
  location: string;
  type: string;
  description: string;
  recap?: string;
  partners?: string;
  image: string;
  imageAlt?: string;
  imageFit?: 'contain';
  video?: string;
  url?: string;
  ctaLabel?: string;
  sections: { title?: string; body: string }[];
  gallery?: { src: string; alt?: string }[];
};

export const eventArchive: ArchiveEvent[] = [
  {
    title: 'HealthTech Innovation Network',
    date: '2026-12-04',
    location: 'Online',
    type: 'Roundtable',
    description: 'Healthcare professionals and startups met to discuss where emerging health technologies could support care and be tested in practice.',
    recap: 'Five teams presented work spanning surgical planning, oncology data, diabetes support and drug discovery.',
    partners: 'EBRD, Chamber of Economy of Montenegro, and Science and Technology Park of Montenegro',
    slug: 'healthtech-innovation-network',
    sections: [
      {
        body: `How can technology help a surgeon plan an operation and make it easier for someone living with diabetes to manage their health between appointments?

These were among the questions we explored today at the HealthTech Innovation Network Montenegro online roundtable, where we brought together healthcare professionals, startups, institutions and development partners.

💡 3DLoom, IT Advanced Services, hashtag#OncoStat, hashtag#DIA and hashtag#DAMRI presented the solutions they’re developing, from 3D models for surgical planning and tools for analysing tissue and cancer data to digital support for people living with diabetes and technology for discovering new medicines.

For startups, the roundtable was a chance to share their work with people who understand the day-to-day needs of healthcare organisations. For healthcare organisations, it was an opportunity to meet the teams and explore where their solutions could be tested through pilot projects.

🤝 The roundtable was organised by Digital Den, with support from the European Bank for Reconstruction and Development (EBRD), the Privredna komora Crne Gore / Chamber of Economy of Montenegro and the Naučno-tehnološki park Crne Gore / Science Technology Park of Montenegro.

Thank you to our partners and everyone who joined the discussion.`,
      },
    ],
    image: '/images/events/archive/healthtech.webp',
    imageFit: 'contain',
    url: 'https://www.digitalden.me/other-events/23',
  },
  {
    title: 'FinTech Innovation Loop Montenegro',
    date: '2026-06-23',
    location: 'Montenegro',
    type: 'Roundtable',
    description: 'A closed roundtable brought banks, startups and development partners together to discuss financial-sector needs and opportunities for pilots.',
    partners: 'EBRD and Chamber of Economy of Montenegro',
    slug: 'fintech-innovation-loop-montenegro',
    sections: [
      { title: "Market needs at the same table", body: "Digital Den convened the first FinTech Innovation Loop Montenegro with banks, startups and development partners. The closed format gave financial institutions room to describe operational challenges and founders a chance to discuss where their products could help." },
      { title: "A route to testing", body: "The discussion focused on what happens after an introduction: validating a solution with the organisations that might use it, identifying pilot projects, and building partnerships that can continue beyond the event." },
    ],
    image: '/images/events/archive/fintech.webp',
    imageFit: 'contain',
    url: 'https://www.digitalden.me/other-events/25',
  },
  {
    title: 'Demo Day Event',
    date: '2025-07-10',
    location: 'Science and Technology Park of Montenegro',
    type: 'Demo Day',
    description: 'Founders pitched to a live audience and a jury on the final day of Digital Den’s Pre-Acceleration Program.',
    recap: 'The jury selected seven startups for Digital Den’s fifth cohort.',
    slug: 'demo-day-2025',
    sections: [
      { title: "The final pitches", body: "Digital Den’s Pre-Acceleration Program culminated at the Science and Technology Park of Montenegro. Founders presented to a live audience and a jury that included representatives of the EBRD, the US Embassy, the programme’s lead mentor Stephan Botz and Digital Den." },
      { title: "Seven startups selected", body: "The jury selected 3DLoom, YachtHe, Valifiy, Pet Travel Advisor, Sysqbit, Benefiti and FlowScout for Digital Den’s fifth cohort. The next stage connected the cohort with opportunities in Belgium, Luxembourg and the Netherlands through MTSB Europe." },
    ],
    image: '/images/events/archive/demo-day.webp',
    url: 'https://www.digitalden.me/other-events/14',
  },
  {
    title: 'SOFTMOVE training',
    date: '2025-07-07',
    location: 'Podgorica, Montenegro',
    type: 'Training',
    description: 'Digital Den hosted professionals from Montenegro, Italy and Albania for hands-on learning about drones, urban mobility and business development.',
    recap: 'The training ran from 7 to 11 July and concluded with a certificate ceremony.',
    slug: 'softmove-training',
    sections: [
      { title: "A regional training programme", body: "Digital Den hosted 16 professionals from Montenegro, Italy and Albania in Podgorica from 7 to 11 July. The training took place under the SOFTMOVE project and the Interreg IPA South Adriatic Programme." },
      { title: "Drones, policy and business development", body: "Interactive sessions covered the development of drone businesses, the role of public institutions in urban air mobility, and the legal frameworks that shape how new services operate. A certificate ceremony closed the programme." },
    ],
    image: '/images/events/archive/softmove.webp',
    url: 'https://www.digitalden.me/other-events/13',
  },
  {
    title: 'Balkan Tech Summit',
    date: '2023-10-16',
    location: 'Podgorica, Kotor, Ulcinj and Cetinje',
    type: 'Summit',
    description: 'A four-day gathering connected Balkan founders and institutions with US investors through panels and meetings across Montenegro.',
    recap: 'The summit ran from 16 to 19 October and marked the formal establishment of the Balkan Tech Fund.',
    slug: 'balkan-tech-summit',
    sections: [
      { title: "Four days across Montenegro", body: "The summit brought US investors and business representatives together with local and regional partners. Panels and discussions took place in Podgorica, Kotor, Ulcinj and Cetinje, connecting visiting investors with founders, companies and institutions from the region." },
      { title: "The Balkan Tech Fund", body: "The gathering marked the formal establishment of the Balkan Tech Fund, a privately backed venture capital fund focused on innovation in the Balkans. The programme was organised in collaboration with the EBRD, Hyatt Regency Kotor Bay Resort, Hotel Ramada and the Assembly of the Municipality of Ulcinj." },
    ],
    image: '/images/events/archive/balkan-summit.webp',
    url: 'https://www.digitalden.me/other-events/9',
  },
];
