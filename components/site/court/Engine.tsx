'use client';

import { useEffect } from 'react';
import { boot } from './boot.js';

export default function Engine() {
  useEffect(() => {
    boot().catch((error) => console.error(error));
  }, []);
  return null;
}
