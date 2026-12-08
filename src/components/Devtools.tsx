import {TanStackDevtools} from '@tanstack/react-devtools';
import {TanStackRouterDevtoolsPanel} from '@tanstack/react-router-devtools';

export default function Devtools() {
  return (
    <TanStackDevtools
      config={{position: 'bottom-right', hideUntilHover: true}}
      plugins={[{name: 'TanStack Router', render: <TanStackRouterDevtoolsPanel />}]}
    />
  );
}
