/**
 * CONEC-TA · Publicación
 *
 * La publicación a https://nfc-foto-graciela.web.app/ la hace el mismo publicador de las
 * invitaciones (proyecto de Apps Script de la plataforma, archivo Hosting.gs) con su cuenta
 * de servicio: sitio "tarjetas" en HOST_SITIOS. Revisa el repo cada 10 minutos y publica solo.
 * Con prisa: en ese proyecto ejecuta publicarTarjetas().
 */
function publicarAhora() {
  return { ok: true, archivos: 0, commit: 'auto', mensaje: 'Se publica sola cada 10 minutos' };
}
