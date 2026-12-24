import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { useParams } from "react-router-dom";
import { api, errMsg } from "../lib/api";
import { useAuth } from "./AuthContext";

const WorkspaceContext = createContext(null);
export const EXPENSE_CATEGORIES = ["Rent", "Salaries", "Utilities", "Deposits", "Software & tools", "Marketing", "Other"];

export function WorkspaceProvider({ children }) {
  const { workspaceId } = useParams();
  const { refreshMe } = useAuth();
  const [workspace, setWorkspace] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    setError(null);
    try {
      const [wsRes, txRes] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/transactions`),
      ]);
      setWorkspace(wsRes.data);
      setTransactions(txRes.data.transactions);
    } catch (e) {
      setError(errMsg(e, "Couldn't load this workspace."));
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addTransaction(form) {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") fd.append(k, v);
    });
    const { data } = await api.post(`/workspaces/${workspaceId}/transactions`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setTransactions((prev) => [data.transaction, ...prev]);
    return data.transaction;
  }

  async function deleteTransaction(id) {
    await api.delete(`/workspaces/${workspaceId}/transactions/${id}`);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  async function updateOwnership(userId, ownershipPct) {
    const { data } = await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { ownershipPct });
    setWorkspace((w) => ({ ...w, members: data.members }));
  }

  async function removeMember(userId, force) {
    const { data } = await api.delete(`/workspaces/${workspaceId}/members/${userId}${force ? "?force=1" : ""}`);
    setWorkspace((w) => ({ ...w, members: data.members }));
  }

  async function renameWorkspace(name) {
    const { data } = await api.patch(`/workspaces/${workspaceId}`, { name });
    setWorkspace((w) => ({ ...w, name: data.name }));
    refreshMe();
  }

  const calc = useMemo(() => computeLedger(workspace?.members || [], transactions), [workspace, transactions]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaceId,
        workspace,
        members: workspace?.members || [],
        transactions,
        loading,
        error,
        calc,
        reload: load,
        addTransaction,
        deleteTransaction,
        updateOwnership,
        removeMember,
        renameWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

function computeLedger(members, transactions) {
  const byMember = {};
  members.forEach((m) => {
    byMember[m.id] = { member: m, contributed: 0, withdrawn: 0, netCapital: 0 };
  });

  let totalContributed = 0;
  let totalWithdrawn = 0;
  let totalExpenses = 0;
  let totalPayments = 0;
  const byCategory = {};
  const byClient = {};

  transactions.forEach((t) => {
    if (t.type === "contribution") {
      totalContributed += t.amount;
      if (byMember[t.memberUserId]) byMember[t.memberUserId].contributed += t.amount;
    } else if (t.type === "withdrawal") {
      totalWithdrawn += t.amount;
      if (byMember[t.memberUserId]) byMember[t.memberUserId].withdrawn += t.amount;
    } else if (t.type === "expense") {
      totalExpenses += t.amount;
      const cat = t.category || "Other";
      byCategory[cat] = (byCategory[cat] || 0) + t.amount;
    } else if (t.type === "payment") {
      totalPayments += t.amount;
      const client = t.clientName || "Other";
      byClient[client] = (byClient[client] || 0) + t.amount;
    }
  });

  Object.values(byMember).forEach((row) => {
    row.netCapital = row.contributed - row.withdrawn;
  });

  const netOperating = totalPayments - totalExpenses;
  const cashRemaining = totalContributed - totalWithdrawn + netOperating;

  let exitTotalPayout = 0;
  const exitRows = Object.values(byMember).map((row) => {
    const ownership = row.member.ownershipPct;
    const expenseShare = ownership != null ? (ownership / 100) * totalExpenses : null;
    const paymentShare = ownership != null ? (ownership / 100) * totalPayments : null;
    const operatingShare = ownership != null ? (ownership / 100) * netOperating : null;
    const payout = operatingShare != null ? row.netCapital + operatingShare : null;
    if (payout != null) exitTotalPayout += payout;
    return { ...row, ownership, expenseShare, paymentShare, operatingShare, payout };
  });

  const ownershipTotal = members.reduce((s, m) => s + (Number(m.ownershipPct) || 0), 0);
  const ownershipComplete = members.length > 0 && Math.round(ownershipTotal * 10) / 10 === 100;

  return {
    byMember,
    totalContributed,
    totalWithdrawn,
    totalExpenses,
    totalPayments,
    byCategory,
    byClient,
    cashRemaining,
    exitRows,
    exitTotalPayout,
    ownershipTotal,
    ownershipComplete,
  };
}
