import { createContext } from 'react';

export const StudyHubContext = createContext({ selected: null, select: () => {}, host: null, wide: true });
