import { NETWORKS, type NetworkSpec, type ResolvedAddress } from "../config/networks";
import { useReveal } from "../lib/hooks";
import { Label, SectionHead, StatusChip } from "./bits";

type Props = {
  active: NetworkSpec;
  resolvedFor: (network: NetworkSpec) => ResolvedAddress;
  onSelect: (key: string) => void;
};

const ORDER = [
  ["1", "Build variable", "A value supplied when the site is built. Wins over everything."],
  ["2", "Browser override", "The address panel above, kept in this browser only."],
  ["3", "Address book", "contracts.seatline in the matching deployments file."],
  ["4", "Deployment record", "The record written after a successful live run."],
];

export function AddressBook({ active, resolvedFor, onSelect }: Props) {
  const ref = useReveal<HTMLDivElement>();

  return (
    <section id="addresses" className="t-shell mt-24 lg:mt-32" ref={ref}>
      <SectionHead
        index="04"
        kicker="Address book"
        title={
          <>
            One file decides <span className="text-accent-dark">every address.</span>
          </>
        }
        lead="No source file in this project contains a hard-coded contract address or an RPC endpoint. Networks and addresses live in the deployment folder; scripts, tests and this page all read from it. Swap the address there and everything follows."
      />

      <div className="t-reveal mt-10 border border-line bg-paper">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-bg">
                {["Network", "Chain", "RPC endpoint", "Contract", "State"].map((head) => (
                  <th key={head} className="t-label px-6 py-4 font-medium text-muted">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NETWORKS.map((network) => {
                const resolved = resolvedFor(network);
                const isActive = network.network === active.network;
                return (
                  <tr
                    key={network.network}
                    className={`border-b border-line-soft transition-colors duration-200 last:border-b-0 ${
                      isActive ? "bg-accent-soft/60" : "hover:bg-bg"
                    }`}
                  >
                    <td className="px-6 py-5 align-top">
                      <button
                        type="button"
                        onClick={() => onSelect(network.network)}
                        className="text-left"
                      >
                        <span className="block font-display text-[16px] font-bold tracking-[-0.03em] text-ink">
                          {network.label}
                        </span>
                        <span className="t-label mt-2 block text-faint">{network.source}</span>
                      </button>
                    </td>
                    <td className="t-nums px-6 py-5 align-top font-mono text-[13px]">
                      {network.chainId}
                    </td>
                    <td className="px-6 py-5 align-top font-mono text-[13px] text-muted">
                      {network.rpcUrl}
                      <span className="t-label mt-2 block text-faint">
                        {network.currency}
                        {network.faucet ? " · faucet published" : " · no faucet listed"}
                      </span>
                    </td>
                    <td className="px-6 py-5 align-top font-mono text-[13px]">
                      {resolved.address ? (
                        <span className="text-ink" title={resolved.address}>
                          {resolved.address.slice(0, 12)}…{resolved.address.slice(-6)}
                        </span>
                      ) : (
                        <span className="text-faint">not configured</span>
                      )}
                      <span className="t-label mt-2 block text-faint">{resolved.label}</span>
                    </td>
                    <td className="px-6 py-5 align-top">
                      <StatusChip
                        status={resolved.origin === "unset" ? "AWAITING DEPLOY" : "READY"}
                        tone={resolved.origin === "unset" ? "draft" : "ratified"}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-8 border-t border-line px-6 py-7 sm:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <Label className="text-muted">Resolution order</Label>
          <ol className="grid gap-4 sm:grid-cols-2">
            {ORDER.map(([step, name, detail]) => (
              <li key={step} className="flex gap-4">
                <span className="t-label t-nums mt-[3px] text-accent-dark">{step}</span>
                <span className="min-w-0">
                  <span className="block font-mono text-[13px] font-medium text-ink">{name}</span>
                  <span className="mt-1 block text-[13px] leading-[1.55] text-muted">{detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
