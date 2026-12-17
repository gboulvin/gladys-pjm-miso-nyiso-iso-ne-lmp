# PJM

Precios marginales locales (LMP) de PJM, MISO, NYISO e ISO-NE, para tarifas de energía indexadas del noreste y el medio oeste de Estados Unidos.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **PJM** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y complete:

- **Mercado**: NYISO, MISO, PJM o ISO-NE.
- **Nodo / zona**: nombre de zona NYISO (p. ej. `N.Y.C.`), nombre de nodo MISO, `pnode_id` de PJM o id de ubicación de ISO-NE (p. ej. `4000`).
- **Clave de suscripción PJM**: solo para PJM, una clave gratuita de [Data Miner](https://dataminer2.pjm.com/).
- **Usuario y contraseña de ISO-NE**: solo para ISO-NE, una cuenta gratuita de servicios web.
- **Umbral de precio alto** ($/MWh) e **intervalo de actualización** (los mercados publican cada 5 minutos).

NYISO y MISO no requieren cuenta. Use **Probar la conexión** para comprobar los ajustes. Las credenciales solo se envían a los servidores del mercado.

## Uso

La integración crea un dispositivo con el LMP en tiempo real y sus componentes de energía, congestión y pérdidas, en $/MWh, con historial.

## Escenas y paneles

**Activadores**: _Precio sobre el umbral_ (el LMP acaba de alcanzar su umbral) y _Precio negativo_, filtrables por mercado. **Acción**: _Actualizar el precio_ lee el LMP ahora y devuelve el precio, la congestión, si supera el umbral y la hora. **Widget**: _Precio LMP_ muestra precio y congestión en vivo, el mercado, el nivel de precio y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/issues).
