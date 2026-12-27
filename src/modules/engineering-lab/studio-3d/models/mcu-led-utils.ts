export type McuGpioMap = Record<
  number | string,
  { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number }
>;

export interface ResolveMcuLedsOptions {
  isPowered: boolean;
  isSimulating?: boolean;
  gpioStates?: McuGpioMap;
  pinKeys: (string | number)[];
  activeLow?: boolean;
  txActive?: boolean;
  rxActive?: boolean;
}

export interface ResolvedMcuLedState {
  pwrLedOn: boolean;
  userLedOn: boolean;
  userLedBrightness: number;
  txLedOn: boolean;
  rxLedOn: boolean;
}

/**
 * Resolves authentic onboard Power, Built-in User (L/D13/GPIO2/GP25/PC13), TX, and RX LED states.
 * Never turns on user/TX/RX LEDs merely because power is applied.
 */
export function resolveMcuLedState({
  isPowered,
  isSimulating = false,
  gpioStates,
  pinKeys,
  activeLow = false,
  txActive = false,
  rxActive = false,
}: ResolveMcuLedsOptions): ResolvedMcuLedState {
  const pwrLedOn = Boolean(isPowered);
  if (!pwrLedOn || !isSimulating) {
    return {
      pwrLedOn,
      userLedOn: false,
      userLedBrightness: 0,
      txLedOn: false,
      rxLedOn: false,
    };
  }

  let userLedBrightness = 0;
  if (gpioStates) {
    for (const key of pinKeys) {
      const st = gpioStates[key] ?? gpioStates[String(key)];
      if (!st) continue;
      if (st.mode === 'OUTPUT') {
        if (st.analogVal > 0 && st.analogVal < 255) {
          const duty = Math.max(0, Math.min(1, st.analogVal / 255));
          userLedBrightness = activeLow ? 1 - duty : duty;
        } else if (st.analogVal >= 255) {
          userLedBrightness = activeLow ? 0 : 1;
        } else {
          const isHigh = st.value === 1;
          userLedBrightness = activeLow ? (isHigh ? 0 : 1) : isHigh ? 1 : 0;
        }
      }
      break;
    }
  }

  return {
    pwrLedOn,
    userLedOn: userLedBrightness > 0.05,
    userLedBrightness,
    txLedOn: Boolean(txActive),
    rxLedOn: Boolean(rxActive),
  };
}
