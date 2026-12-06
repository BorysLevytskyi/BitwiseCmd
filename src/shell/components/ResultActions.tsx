import type React from 'react';
import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

/** The element in a result's header that holds the actions of the view shown in the result (next to its link and remove buttons). */
export const ResultActionsContext = createContext<HTMLElement | null>(null);

/** Shows `children` among the actions in the header of the result this view is shown in. Shows nothing outside a result. */
export default function ResultAction({ children }: { children: React.ReactNode }) {
    const target = useContext(ResultActionsContext);
    return target === null ? null : createPortal(children, target);
}
