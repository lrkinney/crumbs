import { Redirect } from 'expo-router';

/** Plan setup now lives on the Plan tab. */
export default function PlanSetup() { return <Redirect href="/plan" />; }
