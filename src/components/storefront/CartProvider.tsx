"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CartLine,
  CartSummary,
  CartValidationIssue,
  ValidatedCartLine,
} from "@/lib/contracts";
import { validateCart } from "@/lib/storefront/api";
import { generateId } from "@/lib/storefront/format";

export const CART_STORAGE_KEY = "caseandpillow_cart_v1";

const EMPTY_SUMMARY: CartSummary = {
  oneTimeSubtotalCents: 0,
  subscriptionDueTodayCents: 0,
  dueTodayCents: 0,
  recurringQuarterlyCents: 0,
  itemCount: 0,
};

export interface CartContextValue {
  lines: CartLine[];
  validatedLines: ValidatedCartLine[];
  issues: CartValidationIssue[];
  summary: CartSummary;
  isValid: boolean;
  isHydrated: boolean;
  isValidating: boolean;
  validationError: string | null;
  toastMessage: string | null;
  dismissToast: () => void;
  addInsert: (variantId: string, quantity?: number) => void;
  addCover: (
    variantId: string,
    quantity?: number,
    pairedInsertVariantId?: string
  ) => void;
  addStarterSet: (
    insertVariantId: string,
    insertQuantity: number,
    covers: Array<{ variantId: string; quantity: number }>
  ) => void;
  addSubscription: (
    planId: string,
    insertVariantId: string,
    coversPerShipment: number,
    quantity?: number
  ) => void;
  updateLineQuantity: (lineId: string, quantity: number) => void;
  removeLine: (lineId: string) => void;
  clearCart: () => void;
  revalidate: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartLine =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.type === "string" &&
        typeof item.quantity === "number" &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function writeStoredCart(lines: CartLine[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  // If CartProvider has been hoisted into src/app/layout.tsx, avoid nesting duplicate state.
  const existingParentContext = useContext(CartContext);
  if (existingParentContext) {
    return <>{children}</>;
  }
  return <CartProviderInner>{children}</CartProviderInner>;
}

function CartProviderInner({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [validatedLines, setValidatedLines] = useState<ValidatedCartLine[]>([]);
  const [issues, setIssues] = useState<CartValidationIssue[]>([]);
  const [summary, setSummary] = useState<CartSummary>(EMPTY_SUMMARY);
  const [isValid, setIsValid] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const validationSeqRef = useRef(0);

  const announce = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  }, []);

  // Hydrate from localStorage on mount & listen for cross-tab updates
  useEffect(() => {
    setLines(readStoredCart());
    setIsHydrated(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setLines(readStoredCart());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Persist to localStorage whenever hydrated lines change
  useEffect(() => {
    if (!isHydrated) return;
    writeStoredCart(lines);
  }, [lines, isHydrated]);

  const runValidation = useCallback(async (targetLines: CartLine[]) => {
    const seq = ++validationSeqRef.current;
    if (targetLines.length === 0) {
      setValidatedLines([]);
      setIssues([]);
      setSummary(EMPTY_SUMMARY);
      setIsValid(true);
      setValidationError(null);
      setIsValidating(false);
      return;
    }

    setIsValidating(true);
    setValidationError(null);
    try {
      const response = await validateCart(targetLines);
      if (seq !== validationSeqRef.current) return;
      setValidatedLines(response.lines);
      setIssues(response.issues);
      setSummary(response.summary);
      setIsValid(response.valid);
    } catch (err) {
      if (seq !== validationSeqRef.current) return;
      setValidationError(
        err instanceof Error
          ? err.message
          : "Could not validate cart against live inventory."
      );
      setIsValid(false);
    } finally {
      if (seq === validationSeqRef.current) {
        setIsValidating(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void runValidation(lines);
  }, [lines, isHydrated, runValidation]);

  const revalidate = useCallback(async () => {
    await runValidation(lines);
  }, [lines, runValidation]);

  const addInsert = useCallback(
    (variantId: string, quantity = 1) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      setLines((prev) => {
        const idx = prev.findIndex(
          (l) => l.type === "insert" && l.variantId === variantId
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + safeQty };
          return next;
        }
        return [
          ...prev,
          {
            id: generateId("ins"),
            type: "insert",
            variantId,
            quantity: safeQty,
          },
        ];
      });
      announce(
        safeQty === 1
          ? "Added 1 pillow insert to your bag."
          : `Added ${safeQty} pillow inserts to your bag.`
      );
    },
    [announce]
  );

  const addCover = useCallback(
    (variantId: string, quantity = 1, pairedInsertVariantId?: string) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      setLines((prev) => {
        const idx = prev.findIndex(
          (l) =>
            l.type === "cover" &&
            l.variantId === variantId &&
            (l.pairedInsertVariantId ?? undefined) ===
              (pairedInsertVariantId ?? undefined)
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + safeQty };
          return next;
        }
        return [
          ...prev,
          {
            id: generateId("cov"),
            type: "cover",
            variantId,
            quantity: safeQty,
            ...(pairedInsertVariantId ? { pairedInsertVariantId } : {}),
          },
        ];
      });
      announce(
        safeQty === 1
          ? "Added 1 cover to your bag."
          : `Added ${safeQty} covers to your bag.`
      );
    },
    [announce]
  );

  const addStarterSet = useCallback(
    (
      insertVariantId: string,
      insertQuantity: number,
      covers: Array<{ variantId: string; quantity: number }>
    ) => {
      const safeInsertQty = Math.max(1, Math.floor(insertQuantity));
      const validCovers = covers.filter((c) => c.quantity > 0);

      setLines((prev) => {
        const next = [...prev];

        // 1. Add insert as its own separate line
        const insIdx = next.findIndex(
          (l) => l.type === "insert" && l.variantId === insertVariantId
        );
        if (insIdx >= 0) {
          next[insIdx] = {
            ...next[insIdx],
            quantity: next[insIdx].quantity + safeInsertQty,
          };
        } else {
          next.push({
            id: generateId("ins"),
            type: "insert",
            variantId: insertVariantId,
            quantity: safeInsertQty,
          });
        }

        // 2. Add each selected cover as its own separate line paired with selectedInsert
        for (const cover of validCovers) {
          const safeCoverQty = Math.max(1, Math.floor(cover.quantity));
          const covIdx = next.findIndex(
            (l) =>
              l.type === "cover" &&
              l.variantId === cover.variantId &&
              l.pairedInsertVariantId === insertVariantId
          );
          if (covIdx >= 0) {
            next[covIdx] = {
              ...next[covIdx],
              quantity: next[covIdx].quantity + safeCoverQty,
            };
          } else {
            next.push({
              id: generateId("cov"),
              type: "cover",
              variantId: cover.variantId,
              quantity: safeCoverQty,
              pairedInsertVariantId: insertVariantId,
            });
          }
        }

        return next;
      });

      const totalCovers = validCovers.reduce((sum, c) => sum + c.quantity, 0);
      if (totalCovers > 0) {
        announce(
          `Added starter set (${safeInsertQty} ${
            safeInsertQty === 1 ? "insert" : "inserts"
          } + ${totalCovers} ${
            totalCovers === 1 ? "cover" : "covers"
          }) as separate lines to your bag.`
        );
      } else {
        announce(
          `Added ${safeInsertQty} ${
            safeInsertQty === 1 ? "insert" : "inserts"
          } to your bag.`
        );
      }
    },
    [announce]
  );

  const addSubscription = useCallback(
    (
      planId: string,
      insertVariantId: string,
      coversPerShipment: number,
      quantity = 1
    ) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      setLines((prev) => {
        const idx = prev.findIndex(
          (l) =>
            l.type === "subscription" &&
            l.planId === planId &&
            l.insertVariantId === insertVariantId &&
            l.coversPerShipment === coversPerShipment
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + safeQty };
          return next;
        }
        return [
          ...prev,
          {
            id: generateId("sub"),
            type: "subscription",
            planId,
            insertVariantId,
            coversPerShipment,
            quantity: safeQty,
          },
        ];
      });
      announce("Added Quarterly Cover Club subscription to your bag.");
    },
    [announce]
  );

  const updateLineQuantity = useCallback((lineId: string, quantity: number) => {
    if (quantity <= 0) {
      setLines((prev) => prev.filter((l) => l.id !== lineId));
      return;
    }
    const safeQty = Math.min(20, Math.floor(quantity));
    setLines((prev) =>
      prev.map((l) => (l.id === lineId ? { ...l, quantity: safeQty } : l))
    );
  }, []);

  const removeLine = useCallback((lineId: string) => {
    setLines((prev) => prev.filter((l) => l.id !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    setLines([]);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      validatedLines,
      issues,
      summary,
      isValid,
      isHydrated,
      isValidating,
      validationError,
      toastMessage,
      dismissToast,
      addInsert,
      addCover,
      addStarterSet,
      addSubscription,
      updateLineQuantity,
      removeLine,
      clearCart,
      revalidate,
    }),
    [
      lines,
      validatedLines,
      issues,
      summary,
      isValid,
      isHydrated,
      isValidating,
      validationError,
      toastMessage,
      dismissToast,
      addInsert,
      addCover,
      addStarterSet,
      addSubscription,
      updateLineQuantity,
      removeLine,
      clearCart,
      revalidate,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
