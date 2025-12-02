export interface Dilemma {
  id: number;
  title: string;
  question: string;
  optionA: {
    text: string;
    votes: number;
  };
  optionB: {
    text: string;
    votes: number;
  };
  category: string;
  image: string;
}

