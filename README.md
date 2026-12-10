# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.1.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Tooltips (`title`)

- `title` supplements `aria-label` / labels; it never replaces them.
- `app-ui-button` / `app-ui-table-button`: `[ariaLabel]` is also the tooltip; pass `[title]` for a different text.
- Truncated text: `[attr.title]` with the same expression as the visible text (static text: plain `title`).
- Do not add a title that repeats visible text, nor on elements already using `ui-tooltip` / `matTooltip`. Use `ui-tooltip` for rich content.
- Exceptions: decorative `aria-hidden` svgs; auth links/inputs that already have visible text or placeholders; `data-table` collapsible-row span (renders a template).
