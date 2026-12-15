import type { Client } from "../clients";
import { Initials } from "./Initials";
import styles from "./ClientLogo.module.css";

/** Client logo in a rounded square; falls back to initials when there is none. */
export function ClientLogo({ client, size = "sm" }: { client: Pick<Client, "name" | "logo" | "initials">; size?: "sm" | "lg" }) {
  return client.logo ? (
    <img src={client.logo} alt="" className={styles.logo} data-size={size} />
  ) : (
    <Initials text={client.initials} size={size} />
  );
}
