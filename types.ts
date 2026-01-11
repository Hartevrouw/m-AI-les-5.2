
export interface FormState {
  // 1. Algemene gegevens
  studentName: string;
  schoolName: string;
  date: string;
  schoolLocation: string;
  instituteCoach: string;
  stageGroup: string;
  studentCount: string;
  studentCoach: string;
  workplaceSupervisor: string;
  lessonTitle: string;
  schoolCoach: string;

  // 2. Inhoud en doelen
  startingKennis: string;
  startingVaardigheden: string;
  startingGedrag: string;
  procesdoel: string;
  productdoel: string;
  kerndoel: string;
  taalontwikkeling: string;

  // 3. Opbouw
  didactiekType: 'directief' | 'onderzoekend' | '';
  phases: {
    start: PhaseData;
    kern: PhaseData;
    afsluiting: PhaseData;
  };

  // 4. Onderbouwing
  leerinhouden: string;
  vakdidactiek: string;
  bronnen: string;

  // 5. Persoonlijke ontwikkeling
  persoonlijkLeerdoel: string;
  leeruitkomst: string;
  leerfeedback: string;
  prestatiefeedback: string;
  observatieMentor: string;

  // Metadata for AI-generated tracking
  aiGeneratedFields: string[]; 
}

export interface PhaseData {
  tijd: string;
  handelen: string;
  management: string;
  werkvormen: string[]; // ['interactie', 'instructie', etc.]
  groepering: string[]; // ['klassikaal', 'kring', etc.]
  groeperingAantal?: string;
  werkvormenAnders?: string;
}

export const initialFormState: FormState = {
  studentName: '',
  schoolName: '',
  date: '',
  schoolLocation: '',
  instituteCoach: '',
  stageGroup: '',
  studentCount: '',
  studentCoach: '',
  workplaceSupervisor: '',
  lessonTitle: '',
  schoolCoach: '',
  startingKennis: '',
  startingVaardigheden: '',
  startingGedrag: '',
  procesdoel: '',
  productdoel: '',
  kerndoel: '',
  taalontwikkeling: '',
  didactiekType: '',
  phases: {
    start: { tijd: '', handelen: '', management: '', werkvormen: [], groepering: [] },
    kern: { tijd: '', handelen: '', management: '', werkvormen: [], groepering: [] },
    afsluiting: { tijd: '', handelen: '', management: '', werkvormen: [], groepering: [] },
  },
  leerinhouden: '',
  vakdidactiek: '',
  bronnen: '',
  persoonlijkLeerdoel: '',
  leeruitkomst: '',
  leerfeedback: '',
  prestatiefeedback: '',
  observatieMentor: '',
  aiGeneratedFields: [],
};
