export interface SelfUserData {
  userIdentifier?: string;
  userDefinedData?: string;
}

export interface SelfVerificationDetails {
  attestationId?: number;
  userData?: SelfUserData;
  // Other fields are present but not needed for typing here.
  // They are kept as unknown to avoid tight coupling to the SDK type.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
