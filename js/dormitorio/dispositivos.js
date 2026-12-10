
const habitacion = document.getElementById("habitacion");

const estados = {
    luz: false,
    cortinas: false,
    ventilador: false
};

export function ejecutarDispositivo(comando) {

    const acciones = {
        LUZ_ON: {
            dispositivo: "luz",
            valor: true,
            mensaje: "Luz encendida"
        },

        LUZ_OFF: {
            dispositivo: "luz",
            valor: false,
            mensaje: "Luz apagada"
        },

        CORTINAS_ABRIR: {
            dispositivo: "cortinas",
            valor: true,
            mensaje: "Cortinas abiertas"
        },

        CORTINAS_CERRAR: {
            dispositivo: "cortinas",
            valor: false,
            mensaje: "Cortinas cerradas"
        },

        VENTILADOR_ON: {
            dispositivo: "ventilador",
            valor: true,
            mensaje: "Ventilador encendido"
        },

        VENTILADOR_OFF: {
            dispositivo: "ventilador",
            valor: false,
            mensaje: "Ventilador apagado"
        }
    };

    const accion = acciones[comando];

    if (!accion) return null;

    if (estados[accion.dispositivo] === accion.valor) {
        return null;
    }

    estados[accion.dispositivo] = accion.valor;

    actualizarHabitacion();

    return accion.mensaje;
}

function actualizarHabitacion() {

    habitacion.classList.toggle(
        "luz-encendida", estados.luz
    );

    habitacion.classList.toggle(
        "cortinas-abiertas", estados.cortinas
    );

    habitacion.classList.toggle(
        "ventilador-encendido", estados.ventilador
    );

    actualizarIndicador(
        "estado-luz",
        estados.luz,
        "Encendida",
        "Apagada"
    );

    actualizarIndicador(
        "estado-cortinas",
        estados.cortinas,
        "Abiertas",
        "Cerradas"
    );

    actualizarIndicador(
        "estado-ventilador",
        estados.ventilador,
        "Encendido",
        "Apagado"
    );
}

function actualizarIndicador(id, activo, textoActivo, textoInactivo) {

    const elemento = document.getElementById(id);

    elemento.textContent = activo
        ? textoActivo
        : textoInactivo;

    elemento.classList.toggle("activo", activo);
}
