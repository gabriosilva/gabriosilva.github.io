'use client';

import { useEffect } from 'react';
import { listenForSubscribers } from '../listen-for-subscribers.js';
import { boot } from './boot.js';

export default function Engine() {
  useEffect(() => {
    boot().catch((error) => console.error(error));
    return listenForSubscribers();
  }, []);
  return null;
}
