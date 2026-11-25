
(() => {
    "use strict";

    const DURACION_MS = 20 * 60 * 1000;
    const AVISO_MS = 2 * 60 * 1000;

    function iniciar() {
        let venceEn = Date.now() + DURACION_MS;
        let enviando = false;

        
const estilo = document.createElement("style");

estilo.textContent = `
    /*
     * Colores predeterminados del superadministrador.
     */
    .avx-sesion-dialog {
        --avx-primario: var(--admin-primary, #18181b);
        --avx-acento: var(--admin-secondary, #16a34a);
        --avx-boton: var(--admin-primary, #18181b);
        --avx-texto-boton: #ffffff;
        --avx-superficie: var(--admin-surface, #ffffff);
        --avx-texto: var(--admin-text, #27272a);
        --avx-suave: var(--admin-text-soft, #71717a);
        --avx-borde: var(--admin-border, #e4e4e7);

        position: fixed;
        top: 50%;
        left: 50%;
        right: auto;
        bottom: auto;
        transform: translate(-50%, -50%);
        margin: 0;

        width: min(440px, calc(100vw - 32px));
        max-width: calc(100vw - 32px);
        max-height: calc(100dvh - 32px);
        overflow-y: auto;

        padding: 0;
        border: 1px solid var(--avx-borde);
        border-top: 6px solid var(--avx-acento);
        border-radius: 20px;

        background: var(--avx-superficie);
        color: var(--avx-texto);
        font-family: inherit;

        box-shadow: 0 25px 80px rgba(0, 0, 0, .28);
        z-index: 99999;
    }

    /*
     * Cada agencia utiliza sus propios colores.
     * El tema del panel configura estas variables.
     */
    .avx-sesion-dialog.avx-sesion-agencia {
        --avx-primario: var(--panel-primary, #0b1f3a);
        --avx-acento: var(--panel-accent, #ff8a00);
        --avx-boton: var(--panel-accent, #ff8a00);
        --avx-texto-boton: var(--panel-text-on-accent, #ffffff);
        --avx-superficie: var(--panel-surface, #ffffff);
        --avx-texto: var(--panel-text, #172033);
        --avx-suave: var(--panel-text-soft, #748196);
        --avx-borde: var(--panel-border, #e5eaf1);
    }

    .avx-sesion-dialog::backdrop {
        background: rgba(8, 15, 28, .65);
        backdrop-filter: blur(4px);
    }

    .avx-sesion-cuerpo {
        padding: 30px 28px;
        text-align: center;
    }

    .avx-sesion-cuerpo h2 {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        margin: 0 0 18px;

        color: var(--avx-texto);
        font-size: 21px;
        font-weight: 700;
        line-height: 1.4;
    }

    .avx-sesion-cuerpo h2::before {
        content: "!";

        display: inline-grid;
        place-items: center;

        width: 42px;
        height: 42px;
        flex: 0 0 42px;

        background: var(--avx-boton);
        color: var(--avx-texto-boton);
        border-radius: 13px;

        font-size: 24px;
        font-weight: 800;
    }

    .avx-sesion-cuerpo p {
        margin: 0 0 14px;
        color: var(--avx-suave);
        font-size: 14px;
        line-height: 1.7;
    }

    #avx-tiempo {
        display: inline-block;
        padding: 7px 18px;
        margin: 7px 0;

        border: 2px solid var(--avx-acento);
        border-radius: 12px;

        color: var(--avx-texto);
        background: var(--avx-superficie);

        font-size: 23px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        letter-spacing: 1px;
    }

    .avx-sesion-acciones {
        display: flex;
        justify-content: center;
        align-items: stretch;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 24px;
    }

    .avx-sesion-acciones form {
        margin: 0;
    }

    .avx-sesion-acciones button {
        min-height: 44px;
        padding: 12px 18px;

        border: 1px solid var(--avx-borde);
        border-radius: 11px;

        background: var(--avx-superficie);
        color: var(--avx-texto);

        font-family: inherit;
        font-size: 13px;
        font-weight: 700;

        cursor: pointer;
        transition: transform .2s ease, opacity .2s ease;
    }

    .avx-sesion-acciones button:hover:not(:disabled) {
        transform: translateY(-2px);
        opacity: .9;
    }

    .avx-sesion-acciones #avx-continuar {
        background: var(--avx-boton);
        border-color: var(--avx-boton);
        color: var(--avx-texto-boton);
    }

    .avx-sesion-acciones button:disabled {
        opacity: .6;
        cursor: not-allowed;
    }

    #avx-error {
        color: #dc2626;
        font-weight: 600;
    }

    #avx-error[hidden] {
        display: none;
    }

    @media (max-width: 480px) {
        .avx-sesion-cuerpo {
            padding: 25px 20px;
        }

        .avx-sesion-cuerpo h2 {
            font-size: 19px;
        }

        .avx-sesion-acciones {
            flex-direction: column-reverse;
        }

        .avx-sesion-acciones form,
        .avx-sesion-acciones button {
            width: 100%;
        }
    }
`;

document.head.appendChild(estilo);


        const dialogo = document.createElement("dialog");
        dialogo.className = "avx-sesion-dialog";
        if (document.getElementById("panel-theme-config")) {
    dialogo.classList.add("avx-sesion-agencia");
}
        dialogo.setAttribute("aria-labelledby", "avx-titulo");
        dialogo.innerHTML = `
            <div class="avx-sesion-cuerpo">
                <h2 id="avx-titulo">Tu sesión está por expirar</h2>
                <p>Por seguridad, confirma que deseas seguir trabajando.
                   Tiempo aproximado restante: <strong id="avx-tiempo">02:00</strong>.</p>
                <p id="avx-error" role="alert" hidden>
                    No se pudo renovar la sesión. Revisa tu conexión e inténtalo de nuevo.
                </p>
                <div class="avx-sesion-acciones">
                    <form action="/logout" method="POST">
                        <button type="submit">Cerrar sesión</button>
                    </form>
                    <button type="button" id="avx-continuar">Continuar sesión</button>
                </div>
            </div>
        `;
        document.body.appendChild(dialogo);

        const tiempo = dialogo.querySelector("#avx-tiempo");
        const boton = dialogo.querySelector("#avx-continuar");
        const error = dialogo.querySelector("#avx-error");

        dialogo.addEventListener(
            "cancel",
            (evento) => evento.preventDefault()
        );

        function revisar() {
            const restante = venceEn - Date.now();

            if (restante <= 0) {
                window.location.replace("/login");
                return;
            }

            if (restante <= AVISO_MS) {
                const segundos = Math.ceil(restante / 1000);
                const mm = String(Math.floor(segundos / 60)).padStart(2, "0");
                const ss = String(segundos % 60).padStart(2, "0");

                tiempo.textContent = `${mm}:${ss}`;

                if (!dialogo.open) {
                    dialogo.showModal();
                }
            }
        }

        boton.addEventListener("click", async () => {
            if (enviando) return;

            enviando = true;
            boton.disabled = true;
            error.hidden = true;

            try {
                const respuesta = await fetch("/sesion/continuar", {
                    method: "POST",
                    credentials: "same-origin",
                    cache: "no-store",
                    headers: {
                        Accept: "application/json"
                    }
                });

                if (
                    respuesta.status === 401 ||
                    respuesta.status === 403
                ) {
                    window.location.replace("/login");
                    return;
                }

                if (!respuesta.ok) {
                    throw new Error("No renovada");
                }

                venceEn = Date.now() + DURACION_MS;
                dialogo.close();

            } catch {
                error.hidden = false;

            } finally {
                enviando = false;
                boton.disabled = false;
            }
        });

        window.setInterval(revisar, 1000);
        document.addEventListener("visibilitychange", revisar);
        window.addEventListener("pageshow", revisar);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            iniciar,
            { once: true }
        );
    } else {
        iniciar();
    }
})();
