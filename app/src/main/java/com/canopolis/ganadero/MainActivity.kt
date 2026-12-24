package com.canopolis.ganadero

import android.app.Activity
import android.app.AlertDialog
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.OutputStream
import java.security.MessageDigest
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/** Base de datos: un renglón por registro, para poder sincronizar tabletas más adelante. */
class Base(c: Context) : SQLiteOpenHelper(c, "ganadero.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE r (tipo TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY(tipo, id))")
    }
    override fun onUpgrade(db: SQLiteDatabase, a: Int, b: Int) {}

    fun todo(): String {
        val sb = StringBuilder("[")
        readableDatabase.rawQuery("SELECT tipo, json FROM r", null).use { c ->
            while (c.moveToNext()) {
                if (sb.length > 1) sb.append(',')
                sb.append("[").append(JSONObject.quote(c.getString(0))).append(',').append(c.getString(1)).append(']')
            }
        }
        return sb.append("]").toString()
    }

    fun poner(txt: String, vaciar: Boolean) {
        val arr = JSONArray(txt)
        val db = writableDatabase
        db.beginTransaction()
        try {
            if (vaciar) db.delete("r", null, null)
            for (i in 0 until arr.length()) {
                val par = arr.getJSONArray(i)
                val o = par.getJSONObject(1)
                val cv = ContentValues()
                cv.put("tipo", par.getString(0)); cv.put("id", o.getString("id")); cv.put("json", o.toString())
                db.insertWithOnConflict("r", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
}

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var base: Base
    private var archivoCallback: ValueCallback<Array<Uri>>? = null
    private var fotoCamara: Uri? = null
    private val dirFotos get() = File(filesDir, "fotos").apply { mkdirs() }

    companion object {
        const val ELEGIR = 41
        const val RESTAURAR = 42
        const val CARPETA = "GanaderoCanopolis"
        val NOMBRE_FOTO = Regex("^[A-Za-z0-9_-]+\\.jpg$")
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        base = Base(this)
        val cargador = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/fotos/", WebViewAssetLoader.InternalStoragePathHandler(this, dirFotos))
            .build()
        web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = false
        web.settings.textZoom = 100
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                cargador.shouldInterceptRequest(request.url)
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                Log.i("GANADERO", m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")")
                return true
            }
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                archivoCallback?.onReceiveValue(null)
                archivoCallback = cb
                val elegir = Intent(Intent.ACTION_GET_CONTENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "image/*" }
                val extras = ArrayList<Intent>()
                fotoCamara = null
                try {
                    val dir = File(cacheDir, "camara"); dir.mkdirs()
                    dir.listFiles()?.forEach { it.delete() }
                    val f = File(dir, "foto_" + System.currentTimeMillis() + ".jpg")
                    fotoCamara = FileProvider.getUriForFile(this@MainActivity, "com.canopolis.ganadero.fotos", f)
                    extras.add(Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                        putExtra(MediaStore.EXTRA_OUTPUT, fotoCamara)
                        addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    })
                } catch (e: Exception) { fotoCamara = null }
                val ch = Intent.createChooser(elegir, "Foto del animal")
                ch.putExtra(Intent.EXTRA_INITIAL_INTENTS, extras.toTypedArray())
                return try { startActivityForResult(ch, ELEGIR); true } catch (e: Exception) { archivoCallback = null; false }
            }
        }
        web.addJavascriptInterface(Puente(), "Android")
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    override fun onDestroy() {
        web.destroy(); base.close()
        super.onDestroy()
    }

    private fun js(codigo: String) = runOnUiThread { web.evaluateJavascript(codigo, null) }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        when (requestCode) {
            ELEGIR -> {
                var res: Array<Uri>? = null
                if (resultCode == RESULT_OK) {
                    val u = data?.data
                    res = if (u != null) arrayOf(u) else fotoCamara?.let { arrayOf(it) }
                }
                archivoCallback?.onReceiveValue(res)
                archivoCallback = null
            }
            RESTAURAR -> {
                val u = data?.data
                if (resultCode != RESULT_OK || u == null) { js("window.__restaurado(false,'')"); return }
                Thread {
                    val error = try { restaurar(u); "" } catch (e: Exception) { e.message ?: "archivo no válido" }
                    js("window.__restaurado(" + error.isEmpty() + "," + JSONObject.quote(error) + ")")
                }.start()
            }
            else -> super.onActivityResult(requestCode, resultCode, data)
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("window.atras ? window.atras() : false") { r ->
            if (r != "true") AlertDialog.Builder(this).setMessage("¿Salir de Ganadero Canópolis?")
                .setPositiveButton("Sí") { _, _ -> finish() }.setNegativeButton("No", null).show()
        }
    }

    private fun sha256(b: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(b).joinToString("") { "%02x".format(it) }

    /** Lee primero todo el zip y solo después reemplaza: un archivo dañado no borra nada. */
    private fun restaurar(u: Uri) {
        var datos: String? = null
        val tmp = File(cacheDir, "restaurar"); tmp.deleteRecursively(); tmp.mkdirs()
        contentResolver.openInputStream(u)!!.use { ent ->
            ZipInputStream(ent).use { z ->
                while (true) {
                    val e = z.nextEntry ?: break
                    if (e.name == "datos.json") datos = String(z.readBytes(), Charsets.UTF_8)
                    else if (e.name.startsWith("fotos/")) {
                        val n = e.name.removePrefix("fotos/")
                        if (NOMBRE_FOTO.matches(n)) File(tmp, n).outputStream().use { s -> z.copyTo(s) }
                    }
                }
            }
        }
        val txt = datos ?: throw Exception("Ese archivo no es un respaldo de Ganadero Canópolis.")
        val arr = JSONArray(txt)
        if ((0 until arr.length()).none { arr.getJSONArray(it).getString(0) == "conf" }) throw Exception("Ese archivo no es un respaldo de Ganadero Canópolis.")
        copia("Respaldos", "Antes_de_restaurar_" + System.currentTimeMillis() + ".zip", true)
        base.poner(txt, true)
        tmp.listFiles()?.forEach { it.copyTo(File(dirFotos, it.name), overwrite = true) }
        tmp.deleteRecursively()
    }

    private fun copia(carpeta: String, nombre: String, conFotos: Boolean): JSONObject =
        guardar(carpeta, nombre, "application/zip") { s ->
            val z = ZipOutputStream(s)
            z.putNextEntry(ZipEntry("datos.json")); z.write(base.todo().toByteArray(Charsets.UTF_8)); z.closeEntry()
            if (conFotos) dirFotos.listFiles()?.forEach { f ->
                z.putNextEntry(ZipEntry("fotos/" + f.name)); f.inputStream().use { it.copyTo(z) }; z.closeEntry()
            }
            z.finish()
        }

    private fun guardar(carpeta: String, nombre: String, mime: String, escribir: (OutputStream) -> Unit): JSONObject {
        val o = JSONObject()
        var uri: Uri? = null
        try {
            val cv = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, nombre)
                put(MediaStore.MediaColumns.MIME_TYPE, mime)
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/$CARPETA/" + carpeta)
            }
            uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: throw Exception("no se pudo crear el archivo")
            contentResolver.openOutputStream(uri)!!.use(escribir)
            o.put("ok", true); o.put("nombre", nombre); o.put("ruta", "Descargas/$CARPETA/$carpeta/$nombre"); o.put("uri", uri.toString())
        } catch (e: Exception) {
            if (uri != null) try { contentResolver.delete(uri, null, null) } catch (x: Exception) { }
            o.put("ok", false); o.put("error", e.message ?: "error")
        }
        return o
    }

    inner class Puente {
        @JavascriptInterface fun todo(): String = base.todo()
        @JavascriptInterface fun poner(txt: String): String = try { base.poner(txt, false); "" } catch (e: Exception) { e.message ?: "error" }
        @JavascriptInterface fun vaciar(): String = try {
            base.poner("[]", true); dirFotos.listFiles()?.forEach { it.delete() }; ""
        } catch (e: Exception) { e.message ?: "error" }

        @JavascriptInterface fun isSelfTest(): Boolean = intent?.getBooleanExtra("selftest", false) ?: false
        @JavascriptInterface fun selfTestDone(r: String) { Log.i("GANADERO", "RESULTADO_AUTOPRUEBA=$r") }
        @JavascriptInterface fun version(): String = packageManager.getPackageInfo(packageName, 0).versionName ?: ""

        @JavascriptInterface fun saveFile(carpeta: String, nombre: String, b64: String, mime: String): String =
            guardar(carpeta, nombre, mime) { it.write(Base64.decode(b64, Base64.DEFAULT)) }.toString()

        /** Guarda la foto dentro de la app y devuelve su huella. */
        @JavascriptInterface fun savePhoto(nombre: String, b64: String): String = try {
            require(NOMBRE_FOTO.matches(nombre))
            val b = Base64.decode(b64, Base64.DEFAULT)
            File(dirFotos, nombre).writeBytes(b); sha256(b)
        } catch (e: Exception) { "" }
        @JavascriptInterface fun hashPhoto(nombre: String): String = try { sha256(File(dirFotos, nombre).readBytes()) } catch (e: Exception) { "" }

        @JavascriptInterface fun respaldar(nombre: String): String = copia("Respaldos", nombre, true).toString()

        /** Copia diaria solo de datos; conserva las 14 más recientes. */
        @JavascriptInterface fun respaldoDiario(nombre: String): String {
            val r = copia("Respaldos/Automaticos", nombre, false)
            try {
                val viejos = ArrayList<Long>()
                contentResolver.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, arrayOf(MediaStore.MediaColumns._ID),
                    MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?", arrayOf("%/$CARPETA/Respaldos/Automaticos/"),
                    MediaStore.MediaColumns.DATE_ADDED + " DESC")?.use { c -> while (c.moveToNext()) viejos.add(c.getLong(0)) }
                viejos.drop(14).forEach { contentResolver.delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI, MediaStore.MediaColumns._ID + "=?", arrayOf(it.toString())) }
            } catch (e: Exception) { }
            return r.toString()
        }

        @JavascriptInterface fun restaurar() {
            runOnUiThread {
                val i = Intent(Intent.ACTION_OPEN_DOCUMENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "*/*" }
                try { startActivityForResult(i, RESTAURAR) } catch (e: Exception) { js("window.__restaurado(false,'No se pudo abrir el selector de archivos.')") }
            }
        }

        @JavascriptInterface fun abrir(uri: String, mime: String): Boolean = try {
            startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(uri), mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); true
        } catch (e: Exception) { false }

        @JavascriptInterface fun share(uri: String, mime: String, para: String, asunto: String, cuerpo: String) {
            runOnUiThread {
                val i = Intent(Intent.ACTION_SEND).apply {
                    type = mime
                    putExtra(Intent.EXTRA_EMAIL, para.split(";", ",").map { s -> s.trim() }.filter { s -> s.isNotEmpty() }.toTypedArray())
                    putExtra(Intent.EXTRA_SUBJECT, asunto)
                    putExtra(Intent.EXTRA_TEXT, cuerpo)
                    putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                try { startActivity(Intent.createChooser(i, "Enviar reporte")) } catch (e: Exception) { }
            }
        }
    }
}
