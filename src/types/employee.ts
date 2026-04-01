export interface IEvaluator {
  _id?: string
  name: string
  email: string
  token30: string
  token60: string
  token90: string
}

export interface IEmployee {
  _id?: string
  employeeCode: string
  name: string
  department: string
  joiningDate: Date | string
  trainerName: string
  evaluators: IEvaluator[]
  leavesAvailed: number
  lateMarks: number
  createdAt?: Date | string
  updatedAt?: Date | string
}

export interface IEmployeeFormInput {
  employeeCode: string
  name: string
  department: string
  joiningDate: string
  trainerName: string
  evaluators: { name: string; email: string }[]
  leavesAvailed?: number
  lateMarks?: number
}