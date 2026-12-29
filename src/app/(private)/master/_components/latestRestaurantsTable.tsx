const restaurants = [
  {
    name: "Pizzaria do João",
    plan: "Pro",
    status: "Ativo",
    date: "02/05/2025",
  },
  {
    name: "Hamburgueria Prime",
    plan: "Básico",
    status: "Ativo",
    date: "01/05/2025",
  },
  {
    name: "Sushi House",
    plan: "Premium",
    status: "Ativo",
    date: "30/04/2025",
  },
  {
    name: "Açaí do Centro",
    plan: "Básico",
    status: "Bloqueado",
    date: "28/04/2025",
  },
  {
    name: "Cantinho da Pizza",
    plan: "Pro",
    status: "Ativo",
    date: "27/04/2025",
  },
];

export function LatestRestaurantsTable() {
  return (
    <div className="sv-surface sv-card">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="sv-section-title">
          Últimos Restaurantes Cadastrados
        </h2>

        <button className="text-sm font-medium text-primary hover:opacity-80">
          Ver todos
        </button>
      </div>

      <div className="sv-master-table-scroll rounded-lg border border-border" role="region" aria-label="Restaurantes recentes" tabIndex={0}>
        <table role="table" className="sv-records w-full text-left text-sm" data-columns="4">
          <thead role="rowgroup" className="bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr role="row">
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Nome</th>
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Plano</th>
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Status</th>
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Cadastro</th>
            </tr>
          </thead>

          <tbody role="rowgroup" className="divide-y divide-border">
            {restaurants.map((restaurant) => (
              <tr role="row"
                key={restaurant.name}
                className="text-muted-foreground transition hover:bg-accent/50"
              >
                <td role="cell" data-label="Nome" className="px-4 py-4 font-medium text-foreground">
                  {restaurant.name}
                </td>

                <td role="cell" data-label="Plano" className="px-4 py-4">
                  {restaurant.plan}
                </td>

                <td role="cell" data-label="Status" className="px-4 py-4">
                  <span
                    className={`
                      rounded-full px-3 py-1 text-xs font-medium
                      ${
                        restaurant.status === "Ativo"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }
                    `}
                  >
                    {restaurant.status}
                  </span>
                </td>

                <td role="cell" data-label="Cadastro" className="px-4 py-4">
                  {restaurant.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
