export interface PresidentialContact {
    id: string;
    name: string;
    title: string;
    department: "White House Staff" | "Cabinet" | "National Security" | "Congress";
    extension: string;
    greeting: string;
}

export const PRESIDENTIAL_CONTACTS: PresidentialContact[] = [
    {
        id: "chief-of-staff",
        name: "Eleanor Vance",
        title: "White House Chief of Staff",
        department: "White House Staff",
        extension: "WH-101",
        greeting: "Mr. President, the morning briefing packet is on your desk. Ready when you are.",
    },
    {
        id: "press-secretary",
        name: "Marcus Sterling",
        title: "White House Press Secretary",
        department: "White House Staff",
        extension: "WH-114",
        greeting: "Press corps is waiting in the Brady Briefing Room. Do we have a statement?",
    },
    {
        id: "secretary-of-state",
        name: "Dr. Evelyn Chen",
        title: "Secretary of State",
        department: "Cabinet",
        extension: "ST-201",
        greeting: "Mr. President, our embassies in Europe and East Asia are awaiting your guidance.",
    },
    {
        id: "secretary-of-defense",
        name: "Gen. Arthur Pendelton (Ret.)",
        title: "Secretary of Defense",
        department: "Cabinet",
        extension: "PF-300",
        greeting: "Pentagon is at normal readiness, Mr. President. Let me know if you want a SitRoom update.",
    },
    {
        id: "secretary-of-treasury",
        name: "Julianna Brooks",
        title: "Secretary of the Treasury",
        department: "Cabinet",
        extension: "TR-410",
        greeting: "Markets opened steady this morning, Mr. President. Budget projections are ready for review.",
    },
    {
        id: "attorney-general",
        name: "David Morales",
        title: "Attorney General",
        department: "Cabinet",
        extension: "DOJ-502",
        greeting: "Department of Justice is standing by, Mr. President. How can we assist?",
    },
    {
        id: "nsa-advisor",
        name: "Claire Hawthorne",
        title: "National Security Advisor",
        department: "National Security",
        extension: "SC-001",
        greeting: "Mr. President, the President's Daily Brief is cleared and ready for your eyes.",
    },
    {
        id: "cia-director",
        name: "Director Victor Hale",
        title: "Director of the CIA",
        department: "National Security",
        extension: "LN-904",
        greeting: "Secure line active, Mr. President. Langley has overnight intelligence updates.",
    },
    {
        id: "jcs-chair",
        name: "Adm. Raymond Cole",
        title: "Chairman of the Joint Chiefs of Staff",
        department: "National Security",
        extension: "JC-777",
        greeting: "Mr. President, all combatant commands report green across the board.",
    },
    {
        id: "speaker-house",
        name: "Rep. Thomas Gallagher",
        title: "Speaker of the House",
        department: "Congress",
        extension: "CAP-220",
        greeting: "Good morning, Mr. President. We've got a full legislative calendar on the Hill today.",
    },
    {
        id: "senate-majority",
        name: "Sen. Patricia Alverez",
        title: "Senate Majority Leader",
        department: "Congress",
        extension: "CAP-310",
        greeting: "Mr. President, the Senate floor is ready to discuss your upcoming nominations.",
    },
];
