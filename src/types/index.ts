export type EntryStatus = 'not_started' | 'in_progress' | 'completed';

export interface Module {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Submodule {
  id: string;
  module_id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Qna {
  id: string;
  submodule_id: string;
  question: string;
  answer: string;
  my_explanation: string;
  excalidraw_data: any; // Excalidraw JSON canvas data
  status: EntryStatus;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface SqlPractice {
  id: string;
  question: string;
  expected_answer: string;
  my_query: string;
  notes: string;
  status: EntryStatus;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface SystemDesign {
  id: string;
  title: string;
  functional_requirements: string;
  non_functional_requirements: string;
  excalidraw_data: any; // Excalidraw JSON canvas data
  status: EntryStatus;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ProgressLog {
  id: string;
  entity_type: 'qna' | 'sql_practice' | 'system_designs';
  entity_id: string;
  status: EntryStatus;
  user_id: string;
  updated_at: string;
}
