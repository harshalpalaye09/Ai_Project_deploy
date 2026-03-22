export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: 'Needs' | 'Wants' | 'Savings';
  date: string;
}

export interface Budget {
  income: number;
  needs: number;
  wants: number;
  savings: number;
}
