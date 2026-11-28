// Values match the Lab 4 data dictionary / Lab 5 API examples.
export enum Role {
  Applicant = 'Applicant',
  Evaluator = 'Evaluator',
  Admin = 'Admin'
}

export enum ExamMode {
  Practice = 'Practice',
  Official = 'Official'
}

export enum SessionStatus {
  Ongoing = 'Ongoing',
  Completed = 'Completed'
}

export enum QualificationStatus {
  Qualified = 'Qualified',
  NotQualified = 'NotQualified',
  PracticeOnly = 'PracticeOnly'
}
