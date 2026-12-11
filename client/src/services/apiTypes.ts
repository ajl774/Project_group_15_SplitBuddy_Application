
export type ApiExpense = {
  expense_id: number;
  user_id: number;
  amount: number | string;
  date: string;
  description: string;
  type: string;
  group_id: number | null;
  paid_by_user_id?: number;
  status?: string;
};

export type ApiGroup = {
  group_id: number;
  group_name?: string;
  name?: string;
  creator?: number;
};

export type ApiGroupMember = {
  user_id: number;
  full_name: string;
  username: string;
  email: string;
};
