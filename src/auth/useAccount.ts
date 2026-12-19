import { useCallback, useEffect, useMemo, useState } from 'react';
import { accountApi, type Account, type AccountApi } from '../api/account';
import { errorMessage } from '../lib/useAsync';
import { signOutSample, watchSampleReader } from './demo';
import { signOut, watchReader, type Reader } from './reader';

const API_URL = import.meta.env.VITE_API_URL as string | undefined;

export interface ReaderAccount {
  /** undefined while Firebase restores the session. */
  user: Reader | null | undefined;
  account: Account | null;
  error: string | null;
  /** True when quizzes may be started: sample data, or paid/internal access. */
  quizAccess: boolean;
  api: AccountApi | null;
  setAccount: (a: Account) => void;
  refresh: () => Promise<void>;
  signOut: () => void;
}

/** The signed-in reader and their quiz subscription. With sample data
 * (no VITE_API_URL) there's no backend to sign in to: quizzes are open, and
 * a stand-in account shows what signing in is for. */
export function useAccount(): ReaderAccount {
  const [user, setUser] = useState<Reader | null | undefined>(undefined);
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => (API_URL ? watchReader(setUser) : watchSampleReader(setUser)), []);

  const api = useMemo(() => (user && API_URL ? accountApi(API_URL, () => user.getIdToken()) : null), [user]);
  const refresh = useCallback(async () => {
    if (!api) return;
    setError(null);
    try {
      setAccount(await api.get());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [api]);
  useEffect(() => {
    setAccount(null);
    refresh();
  }, [refresh]);

  return { user, account, error, quizAccess: !API_URL || !!account?.quizAccess, api, setAccount, refresh, signOut: API_URL ? signOut : signOutSample };
}
