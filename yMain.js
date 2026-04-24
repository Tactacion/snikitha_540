// jshint esversion: 9 
// @ts-check

import * as THREE from "./CS559/Demos/three.js-master/build/three.module.js";
import { OrbitControls } from "./CS559/Demos/three.js-master/examples/jsm/controls/OrbitControls.js";
import { DragControls } from "./CS559/Demos/three.js-master/examples/jsm/controls/DragControls.js";
import { TransformControls } from "./CS559/Demos/three.js-master/examples/jsm/controls/TransformControls.js";

// TODO add cookie support
// TODO drawing canvas and convert to latex
// TODO clean up duplicate functions
// TODO multi-file grading
// TODO process zip files
// TODO combine module import statements on the same page
// TODO replicate simple version of the YTex

//#region HTML Objects
/**
 * Get the value or innerHTML if it starts with @ if it exists
 * @param {any} s The string or field name
 * @param {any} def The default string
 * @param {boolean} field Whether to force convert to field name
 * @returns {any}
 */
export function get_value(s = undefined, def = undefined, field = false) {
    if (typeof def == "string") return get_str(s, def, field);
    else if (typeof def == "number") return get_num(s, def, true, field);
    else if (typeof def == "boolean") return get_boo(s, def, field);
    else return s;
}

/**
 * Get the value or innerHTML if it starts with @ if it exists
 * @param {string|number|boolean|string[]|number[]} s The string or field name
 * @param {string} def The default string
 * @param {boolean} field Whether to force convert to field name
 * @param {string} rep To replace \n \t use rep = "nt"
 * @returns {string}
 */
export function get_str(s = "", def = "", field = false, rep = "") {
    if (is_vec(s)) {
        let ret;
        for (let si of s) {
            ret = get_str(si, null, field);
            if (ret != null) return ret;
        }
        return def;
    }
    else if (typeof s == "number" || typeof s == "boolean") return String(s);
    else if (s == undefined || s == null || s == "") return def;
    let str = field ? field_name(String(s), true) : String(s);
    if (str.startsWith("@")) {
        let elem = get_elem(str);
        if (elem == null) return def;
        let type = get_elem_type(elem);
        if (type == "input_checkbox") return String(elem.checked);
        else if (starts_with(type, ["input", "select"])) return replace_slash(elem.value, rep);
        else return replace_slash(elem.value, rep) || replace_slash(elem.innerHTML, rep) || def;
    }
    else return replace_slash(str, rep) || def;
}

/**
 * Get the value or innerHTML if it starts with @ if it exists
 * @param {string|number|boolean|string[]|number[]} s The string or field name
 * @param {string} def The default string
 * @param {string} rep To replace \n \t use rep = "nt"
 * @returns {string}
 */
export function get_set_str(s = "", def = "", rep = "") {
    let str = get_str(s, def, true, rep);
    if (str == "") str = def;
    set_str(str, String(s));
    return str;
}

/**
 * Get the number of a field
 * @param {any} s The string or field name
 * @param {number} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {boolean} field Whether to force conversion to field name
 * @returns {number}
 */
export function get_num(s = "", def = 0, eva = false, field = false) {
    if (is_vec(s)) {
        let ret;
        for (let si of s) {
            ret = get_num(si, null, eva, field);
            if (ret != null) return ret;
        }
        return def;
    }
    else if (s == undefined || s == null || s == "") return def;
    else if (typeof s == "number") return s;
    else {
        let str = get_str(s, "", field);
        let num = Number(str);
        if (str.trim() == "") return def;
        else if (eva && isNaN(num)) return get_eval(str, def);
        else if (isNaN(num)) return def;
        else return num;
    }
}

/**
 * Get the number of a field
 * @param {any} s The string or field name
 * @param {number} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @returns {number}
 */
export function get_set_num(s = "", def = 0, eva = false, d = 4) {
    let str = get_str(s, "", true);
    let num = get_num(s, def, eva, true);
    if (str == "") {
        num = def;
        set_str(round(num, d), String(s));
    }
    return num;
}

/**
 * Get vector from a field
 * @param {any} s The string or field name
 * @param {number[]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {boolean} field Whether to force conversion to field name
 * @param {string} sep The separator of each element
 * @param {string} l The left bracket
 * @param {string} r The left bracket
 * @returns {number[]} 
 */
export function get_vec(s = "", def = [], eva = false, field = false, sep = ",", l = "[", r = "]") {
    let str = get_str(s, "", field);
    if (str) return str_to_vec(str, eva, sep, l, r);
    else return def;
}

/**
 * Get vector from a field
 * @param {any} s The string or field name
 * @param {number[]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} sep The separator of each element
 * @param {string} l The left bracket
 * @param {string} r The left bracket
 * @returns {number[]} 
 */
export function get_set_vec(s = "", def = [], eva = false, d = 4, sep = ",", l = "", r = "") {
    let str = get_str(s, "", true);
    let vec = def;
    if (str == "") {
        vec = def;
        set_str(vec_to_str(vec, d, sep, l, r), String(s));
    }
    else vec = get_vec(s, def, eva, true, sep, l, r);
    return vec;
}

/**
 * Get vector from a field, if not correct length, force to default
 * @param {any} s The string or field name
 * @param {number[]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} sep The separator of each element
 * @param {string} l The left bracket
 * @param {string} r The left bracket
 * @returns {number[]} 
 */
export function get_reset_vec(s = "", def = [], eva = false, d = 4, sep = ",", l = "", r = "") {
    let str = get_str(s, "", true);
    let vec = get_vec(s, def, eva, true, sep, l, r);
    let res = true;
    if (str == "") vec = def;
    else if (vec.length != def.length) vec = force_def(vec, def);
    else res = false;
    if (res) set_str(vec_to_str(vec, d, sep, l, r), String(s));
    return vec;
}

/**
 * Force the vector to be same size as def
 * @param {any} v The vector
 * @param {any} def The default number
 * @returns {any}
 */
export function force_def(v = [], def = []) {
    if (is_vec(def)) {
        let ret = [];
        for (let i = 0; i < def.length; i++) ret.push(i < v.length ? force_def(v[i], def[i]) : def[i]);
        return ret;
    }
    else return v;
}

/**
 * Get matrix from a field
 * @param {any} s The string or field name
 * @param {number[][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {boolean} field Whether to force conversion to field name
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {number[][]}
 */
export function get_mat(s = "", def = [[]], eva = false, field = false, row = "\n", col = ",", ol = "[", or = "]", il = "[", ir = "]") {
    let str = get_str(s, "", field);
    if (str) {
        if (row == "\n") return str_to_mat_line(str, eva, col);
        else return str_to_mat(str, eva, row, col, ol, or, il, ir);
    }
    else return def;
}

/**
 * Get matrix from a field
 * @param {any} s The string or field name
 * @param {number[][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {number[][]}
 */
export function get_set_mat(s = "", def = [[]], eva = false, d = 4, row = "\n", col = ", ", ol = "", or = "", il = "", ir = "") {
    let str = get_str(s, "", true);
    let mat = def;
    if (str == "") {
        mat = def;
        set_str(mat_to_str(mat, d, row, col, ol, or, il, ir), String(s));
    }
    else mat = get_mat(s, def, eva, true, row, col, ol, or, il, ir);
    return mat;
}

/**
 * Get matrix from a field
 * @param {any} s The string or field name
 * @param {number[][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {number[][]}
 */
export function get_reset_mat(s = "", def = [[]], eva = false, d = 4, row = "\n", col = ",", ol = "", or = "", il = "", ir = "") {
    let str = get_str(s, "", true);
    let mat = get_mat(s, def, eva, true, row, col, ol, or, il, ir);
    let res = true;
    if (str == "") mat = def;
    else if (n_row(mat) != n_row(def) || n_col(mat) != n_col(def)) mat = force_def(mat, def);
    else res = false;
    if (res) set_str(mat_to_str(mat, d, row, col, ol, or, il, ir), String(s));
    return mat;
}

export function str_to_map(s = "", row = "\n", colon = ":", col = ", ", eva = false) {
    let items = s.split(row);
    let map = [];
    for (let i = 0; i < items.length; i++) {
        let pair = items[i].split(colon);
        if (pair.length >= 2) {
            let key = eva ? get_num(pair[0]) : pair[0].trim();
            let value = eva ? (col ? str_to_vec(pair[1], false, col) : get_num(pair[1])) : (col ? str_to_str_vec(pair[1], col) : pair[1].trim());
            map.push({ key: key, value: value });
        }
    }
    return map;
}

export function map_to_str(map = [], row = "\n", colon = ":", col = ", ", d = 4) {
    let txt = "";
    for (let item of map) txt += (txt ? row : "") + item.key + colon + (is_vec(item.value) ? vec_to_str(item.value, d, col) : item.value);
    return txt;
}

export function get_map(s = "", def = [], eva = false, field = false, row = "\n", colon = ":", col = ",") {
    let str = get_str(s, "", field);
    if (str) return str_to_map(str, row, colon, col, eva);
    else return def;
}

/**
 * Split multiple lines by sep
 * @param {string} s The string to split 
 * @param {string} sep The separator
 * @param {boolean} contain Whether the line contains the separator
 * @param {boolean} field Whether s is field name
 * @returns {string[]}
 */
export function split_line_start(s = "", sep = "-----", contain = false, field = false) {
    let str = get_str(s, "", field);
    if (str) {
        let ls = str.split("\n");
        let cur = "";
        let ret = [];
        for (let l of ls) {
            if (l.startsWith(sep) || (contain && l.includes(sep))) {
                ret.push(cur.trim());
                cur = "";
            }
            cur += l + "\n";
        }
        ret.push(cur.trim());
        return ret;
    }
    return [""];
}

/**
 * Get multiple matrices from a field
 * @param {string} s The string
 * @param {number[][][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {boolean} field Whether to force conversion to field name
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns number[][][]
 */
export function get_weights(s = "", def = [[[]]], eva = false, field = false, sep = "-----", row = "\n", col = ",", ol = ",", or = "", il = "", ir = "") {
    return split_line_start(s, sep, false, field).map((l, i) => get_mat(l, get_i(def, i), eva, false, row, col, ol, or, il, ir));
}

/**
 * Get multiple matrices from a field
 * @param {string} s The string
 * @param {number[][][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} sep The separator of each element
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns number[][][]
 */
export function get_set_weights(s = "", def = [[[]]], eva = false, d = 4, sep = "-----", row = "\n", col = ",", ol = ",", or = "", il = "", ir = "") {
    let str = get_str(s, "", true);
    let mat = def;
    if (str == "") {
        mat = def;
        set_str(weights_to_str(mat, d, row, col, ol, or, il, ir), String(s));
    }
    else mat = get_weights(s, def, eva, true, sep, row, col, ol, or, il, ir);
    return mat;
}


/**
 * Get 3D array (game matrix) from a field
 * @param {any} s The string or field name
 * @param {number[][][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {boolean} field Whether to force conversion to field name
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @param {string} el The element left bracket
 * @param {string} er The element right bracket
 * @returns {number[][][]}
 */
export function get_game(s = "", def = [[[]]], eva = false, field = false, row = "\n", col = ";", ele = ",", ol = "", or = "", il = "[", ir = "]", el = "(", er = ")") {
    let str = get_str(s, "", field);
    if (str) {
        if (row == "\n") return str_to_game_line(str, eva, col, ele, 0);
        else return str_to_game(str, eva, row, col, ele, ol, or, il, ir, el, er);
    }
    else return def;
}

/**
 * Get matrix from a field
 * @param {any} s The string or field name
 * @param {number[][][]} def The default number
 * @param {boolean} eva Whether to possibly evaluate the expression
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {number[][][]}
 */
export function get_set_game(s = "", def = [[[]]], eva = false, d = 4, row = "\n", col = "; ", ele = ", ", ol = "", or = "", il = "", ir = "", el = "(", er = ")") {
    let str = get_str(s, "", true);
    let mat = get_game(s, def, eva, true, row, col, ele, ol, or, il, ir, el, er);
    if (str == "") {
        mat = def;
        set_str(game_to_str(mat, d, row, col, ele, ol, or, il, ir, el, er), String(s));
    }
    return mat;
}

/**
 * Get the boolean of a field
 * @param {any} s The string or field name
 * @param {boolean} def The default number
 * @param {boolean} field Whether to force conversion to field name
 * @returns {boolean}
 */
export function get_boo(s = "", def = false, field = false) {
    if (is_vec(s)) {
        let ret;
        for (let si of s) {
            ret = get_boo(si, null, field);
            if (ret != null) return ret;
        }
        return def;
    }
    else if (s == undefined || s == null || s == "") return def;
    else if (typeof s == "number") return s != 0;
    else {
        if (field || s.startsWith("@")) {
            let elem = get_elem(s);
            if (elem) {
                if (get_elem_type(elem) == "input_checkbox") return elem.checked;
                else return get_boo(get_str(s, "", field), def, false);
            }
            else return def;
        }
        else return (starts_with(String(s), ["f", "F", "0"]) == "");
    }
}

/**
 * Get the boolean of a field
 * @param {any} s The string or field name
 * @param {boolean} def The default number
 * @returns {boolean}
 */
export function get_set_boo(s = "", def = false) {
    let str = get_str(s, "", true);
    let boo = get_boo(s, def, true);
    if (str == "") {
        boo = def;
        set_str(boo, String(s));
    }
    return boo;
}

/**
 * Get the element, remove the dollar sign
 * @param {string} name 
 * @returns {any}
 */
export function get_elem(name = "") {
    return document.getElementById(field_name(name, false));
}

/**
 * Get type given element, format:tagName_type
 * @param {any} element An HTML element 
 * @returns {any}
 */
export function get_elem_type(element = null) {
    if (typeof element == "string") return get_elem_type(get_elem(element));
    else if (element) {
        let name = element.tagName.toLowerCase();
        if (element.type !== undefined) return name + "_" + element.type.toLowerCase();
        else return name;
    }
    else return "null";
}

/**
 * Set string s to field with id d, $ means to latex $ ... $, $$ means to latex $$ ... $$
 * @param {number|string|string[]|number[]|number[][]|boolean|boolean[]} s The string
 * @param {string|string[]} d The field to set it in
 * @param {string} rep To replace \n \t use rep = "nt"
 * @returns {any}
 */
export function set_str(s = "", d = "", rep = "") {
    if (is_vec(d)) d.forEach((di, i) => set_str(get_i(s, i, ""), di, rep));
    else if (d.includes(";")) set_str(s, d.split(";"), rep);
    else {
        let str = "";
        if (is_mat(s)) str = mat_to_str_line(s);
        else if (is_vec(s)) str = vec_to_str_line(s);
        else str = get_str(s, "", false, rep);
        let element = get_elem(d);
        if (element) {
            let type = get_elem_type(element);
            if (starts_with(type, "img")) {
                if (element.src !== undefined) element.src = str;
            }
            else if (str.startsWith("$")) {
                str = pre_tex(str);
                if (str.startsWith("$$")) str = to_tex(str.substring(2).trim(), 2);
                else str = to_tex(str.substring(1).trim(), 1);
                str = post_tex(str);
                if (element.innerHTML !== undefined) {
                    element.innerHTML = str;
                    //MathJax.typeset();
                    //MathJax.Hub.processSectionDelay = 0;
                    //MathJax.Hub.Queue(["Typeset", MathJax.Hub, element]);
                }
                else print_error("Not text element: " + d);
            }
            else {
                if (starts_with(type, ["span", "code"])) element.innerHTML = str;
                else if (starts_with(type, ["input", "text", "select"])) element.value = str;
                else print_error("Not text element: " + d);
            }
        }
    }
}

/**
 * Add string s to field d
 * @param {string} s String
 * @param {string} d Field
 * @param {string} sep Separator 
 * @param {string} remove Whether to remove
 */
export function add_str(s = "", d = "", sep = "\n", remove = "") {
    if (remove) set_str("", s);
    else {
        let list = get_str(d, "", true);
        set_str(list + (list ? sep : "") + get_str(s), d);
    }
}

/**
 * Replace the t by r in string s.
 * @param {string} s The string
 * @param {string[]|number[]} r The replacement
 * @param {string} t The target
 * @returns {string}
 */
export function fill_str(s = "", r = [], t = "??") {
    let list = get_str(s, "").split(t);
    let txt = list[0];
    for (let i = 1; i < list.length; i++) txt += r[(i - 1) % r.length] + list[i];
    if (s.startsWith("@")) set_str(txt, s);
    return txt;
}

/**
 * Set boolean values to check boxes.
 * @param {string|string[]} boxes Field names 
 * @param {boolean|boolean[]} check Set to
 */
export function set_boo(boxes = [""], check = true) {
    if (is_vec(check) && is_vec(boxes)) boxes.forEach((bi, i) => set_boo(bi, get_i(check, i, true)));
    else if (is_vec(boxes)) boxes.forEach(bi => set_boo(bi, check));
    else {
        let box = get_elem(String(boxes));
        if (box) box.checked = check;
    }
}

/**
 * Change the color of an element
 * @param {string} s The field
 * @param {string} back Background color
 * @param {string} front Text color
 */
export function set_color(s = "", back = "", front = "") {
    let elem = get_elem(s);
    if (back) elem.style.background = back;
    if (front) elem.style.color = front;
}

/**
 * Set the function for a button
 * @param {string} s The field
 * @param {function} fun The function
 */
export function set_button(s = "", fun, clk = true) {
    let elem = get_elem(s);
    if (fun) {
        elem.onclick = fun;
        if (clk) elem.click();
    }
}

/**
 * Sync the slider values with the value displays
 * @param {string|string[]} sliders Slider names
 * @param {string|string[]} values Value field names
 * @param {string} check On changed check
 * @param {string} value Value on changed
 */
export function sync_slider(sliders = [""], values = [""], check = "", value = "1", vec = "") {
    let list = is_vec(sliders) ? sliders.map(si => get_str(si, "", true)) : [get_str(sliders, "", true)];
    set_str(list, values);
    if (check) set_str(value, check);
    if (is_vec(sliders) && vec) set_str(vec_to_str_line(list), vec);
}

export function sync_canvas_img(canvas = "", image = "") {
    let obj = get_canvas_objects(canvas);
    let im = get_object_by_type(obj, ["img", "back", "slide"], true);
    if (!im) {
        let cvs = get_elem(canvas);
        im = { type: "img", img: new Image(), x0: 0, y0: 0, x1: cvs.width, y1: cvs.height };
        obj.push(im);
    }
    let img = get_elem(image);
    img.onload = function () {
        im.img.src = img.src;
    }
}

// Print error to multiple places
export function print_error(s = "", id = "error") {
    console.log(s);
    let element = get_elem(field_name(id));
    if (element != null && element.innerHTML != undefined) element.innerHTML = s;
}

// Get the break line string
export function get_br() {
    return " <br>\n";
}

export function get_tab() {
    return "    ";
}

/**
 * Get the answer of the question
 * @param {string} state The answer
 * @param {string} canvas Name of the question
 * @param {any} fun Set function (for "custom" and "move")
 * @returns {any}
 */
export function set_state(state = "", canvas = "", fun = undefined) {
    let name = field_name(canvas, false);
    set_str(state, name + "_state");
    if (fun) {
        if (starts_with(state, "custom")) set_func(name + "_mouse", fun);
        else if (starts_with(state, ["move", "select"])) set_func(name + "_move", fun);
        else set_func(name + "_" + state, fun);
    }
}

/**
 * Get the inner variable in the outer class
 * @param {string} outer The class name
 * @param {string} inner The variable name
 * @param {any} def Default value
 * @returns {any}
 */
export function get_global(outer = "data", inner = "x", def = null) {
    if (!window[outer]) window[outer] = {};
    if (!window[outer][inner]) window[outer][inner] = def;
    return window[outer][inner];
}

/**
 * Set the inner variable in the outer class to x
 * @param {string} outer The class name
 * @param {string} inner The variable name
 * @param {any} x The variable value
 * @returns {any}
 */
export function set_global(outer = "data", inner = "x", x = []) {
    if (!window[outer]) window[outer] = {};
    window[outer][inner] = x;
}

// TODO read PDF too? PDF.js
/**
 * Read the file (text or image) and put into the field s
 * @param {any} event File event
 * @param {string} s Field name to put the text or image in
 * @param {string} file_sep How to separate file
 * @param {string} name_sep How to separate file names
 * @param {number} cur (Helper)
 * @returns {any}
 */
export function read_file(event, s = "", file_sep = "\n----- ----- ----- -----\n", name_sep = "\t", cur = 0) {
    let input = event.target;
    let reader = new FileReader();
    reader.onload = function () {
        set_str((cur == 0 ? "" : get_str(s, "", true) + file_sep) + String(reader.result), s);
        if (cur < input.files.length - 1) {
            read_file(event, s, file_sep, name_sep, cur + 1);
        }
        else {
            set_str("", s + "_input");
            set_str("1", s + "_update");
        }
    };
    let output = get_elem_type(get_elem(s));
    set_str((cur == 0 ? "" : get_str(s + "_name", "", true) + name_sep) + input.files[cur].name, s + "_name");
    if (starts_with(output, "img")) reader.readAsDataURL(input.files[cur]);
    else if (starts_with(output, "text")) reader.readAsText(input.files[cur]);
}

/**
 * Download the image in the canvas element s
 * @param {string} s The name of the canvas element
 * @param {string} file The filename
 * @returns {any}
 */
export function download_image(s = "", file = s) {
    let download = document.createElement('a');
    let name = get_str(file);
    if (name.trim() == "") name = "image";
    download.download = file_name(name, ".png");
    let sc = field_name(s, false);
    let renderer = get_global("renderer", sc, 0);
    if (renderer) {
        let scene = get_global("context", sc);
        let camera = get_global("camera", sc);
        renderer.render(scene, camera);
        let url = renderer.domElement.toDataURL("image/png");
        download.href = url;
        download.click();
    }
    else {
        let canvas = get_elem(s);
        canvas.toBlob(function (blob) {
            let url = URL.createObjectURL(blob);
            download.href = url;
            download.click();
        });
    }
}

/**
 * Download the image in the canvas element s
 * @param {string} s The name of the canvas element
 * @param {string} file The filename
 * @returns {any}
 */
export function download_video(s = "", file = s, time = "5", timer = "") {
    let download = document.createElement('a');
    let name = get_str(file);
    if (name.trim() == "") name = "video";
    download.download = file_name(name, ".mp4");
    let canvas = get_elem(s);
    let stream = canvas.captureStream(30);
    let recorder = new MediaRecorder(stream);
    let chunks = [];
    let run = get_num(time);
    recorder.ondataavailable = function (e) {
        chunks.push(e.data);
    }
    recorder.onstop = function (e) {
        let blob = new Blob(chunks, { type: "video/mp4" });
        chunks = [];
        let url = URL.createObjectURL(blob);
        download.href = url;
        download.click();
        URL.revokeObjectURL(url);
    }
    let t = run;
    let ft = function () {
        t -= 1;
        set_str(t, timer);
    };
    set_str(t, timer);
    let interval = setInterval(ft, 1000);
    recorder.start();
    let fz = function () {
        recorder.stop();
        clearInterval(interval);
        set_str("-", timer);
    }
    setTimeout(fz, run * 1000);
}

/**
 * Download the file with name file with s in the file
 * @param {string} s The text to put in the file
 * @param {string} file The file name
 * @param {string} remove The strings to remove, separated by ;;
 * @returns {any}
 */
export function download_file(s = "", file = s, remove = "<br>") {
    let filename = file_name(get_str(file), "");
    let text = replace(get_str(s), remove.split(";;"), "");
    let element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
}

/**
 * Download the file with name file with s in the file
 * @param {string} file The file name
 * @returns {any}
 */
export function download_all_area(file = "text.txt") {
    let text = "-\n";
    let a = document.getElementsByTagName("textarea");
    for (let ai of a) text += "@" + ai.id + "\n" + ai.value + "\n\n";
    download_file(text.trim(), file);
}

/**
 * Download the drawings from a canvas as a file
 * @param {string} name The canvas name 
 */
export function download_drawing(name = "canvas") {
    let lines = get_canvas_lines(name);
    let str = "";
    let end = {};
    for (let l of lines) {
        end = l[l.length - 1];
        str += end.pg + "," + end.t0 + "," + end.c0;
        for (let li of l) str += "," + li.x + "," + li.y;
        str += "\n";
    }
    download_file(str, name);
}

/**
 * Submit to Google Form
 * @param {string} s Form name
 * @param {string} script Script URL
 * @param {string} message Output field
 * @param {string} check Confirm
 * @param {string} confirm Captcha
 * @returns {any} 
 */
export function submit_file(s = "", script = "", message = "", check = "", confirm = "") {
    let form = document.forms[s];
    form.addEventListener('submit', e => {
        e.preventDefault();
        let checkbox = get_elem(check);
        let captcha = get_str(confirm, "yes", true);
        let exist = get_str(message, "", true);
        if (!exist && captcha && (!checkbox || checkbox.checked)) {
            fetch(script, { method: 'POST', body: new FormData(form) })
                .then(() => set_str("Successful submission.", message))
                .catch(error => set_str("Error submission: " + error.message, message));
            checkbox.checked = false;
        }
        else if (exist) set_str("Error submission: already submitted once, to submit again, please click the Grade button first.", message);
        else if (!captcha) set_str("Error submission: missing ID.", message);
        else if (checkbox && (!checkbox.checked)) set_str("Error submission: please check the checkbox to confirm the submission.", message);
    });
}

// TODO Check this hard refresh page
export function hard_refresh() {
    const t = parseInt(Date.now() / 10000); //10s tics
    const x = localStorage.getItem("t");
    localStorage.setItem("t", t);
    if (x != t) location.reload(true) //force page refresh from server
    else { //refreshed from server within 10s
        const a = document.querySelectorAll("a, link, script, img")
        var n = a.length
        while (n--) {
            var tag = a[n]
            var url = new URL(tag.href || tag.src);
            url.searchParams.set('r', t.toString());
            tag.href = url.toString(); //a, link, ...
            tag.src = tag.href; //rerun script, refresh img
        }
    }
    window.location.href = window.location.href;
}

/**
 * Text to speech
 * @param {string} text The text to speak
 * @param {number} voice Index of the voice
 * @returns {any}
 */
export function to_speech(text = "Hello World!", voice = 1) {
    let msg = new SpeechSynthesisUtterance();
    let voices = window.speechSynthesis.getVoices();
    msg.voice = voices[get_num(voice, 1)];
    msg.text = get_str(text);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(msg);
}

/**
 * Select the text field
 * @param {string} s Field name
 * @returns {any}
 */
export function select_field(s = "") {
    let f = get_elem(s);
    if (f) f.select();
}

/**
 * Hide an element
 * @param {string} name The name of the element
 * @returns {any}
 */
export function hide(name = "", hide = false) {
    let element = get_elem(name);
    if (element) element.hidden = hide ? true : !element.hidden;
}

/**
 * Hide all elements with the same tag
 * @param {string} name The tag of the element
 * @returns {any}
 */
export function hide_all(name = "button") {
    let collection = document.getElementsByTagName(name);
    for (let c of collection) c.style.display = "none";
}

/**
 * Expand all details tags
 * @returns {any}
 */
export function expand_all() {
    let list = document.getElementsByTagName("details");
    for (let i = 0; i < list.length; i++) list[i].setAttribute("open", "true");
}

/**
 * Assign button function to the field when enter key is hit
 * @param {string} field Field id
 * @param {string} button Button id
 * @returns {any}
 */
export function enter_button(field = "", button = "") {
    let text = get_elem(field);
    let but = get_elem(button);
    let type = get_elem_type(text);
    if (text && but) {
        text.addEventListener("keydown", function (event) {
            if (event.keyCode === 13 && (starts_with(type, "input") || event.ctrlKey)) {
                event.preventDefault();
                but.click();
            }
        });
    }
}

/**
 * Combine fields
 * @param {string} files Files 
 * @param {string} combined Combined
 * @returns {any}
 */
export function combine_fields(files = "", combined = "", comma = ",") {
    let names = files.split(comma);
    let list = [];
    names.forEach(n => list.push(get_str(n).trim()));
    set_str(list.join("\n-----\n"), combined);
}

/**
 * Split fields
 * @param {string} files Files 
 * @param {string} combined Combined
 * @returns {any}
 */
export function split_fields(combined = "", files = "", comma = ",") {
    let text = get_str(combined, "", true);
    let names = files.split(comma);
    let list = text.split("\n-----\n");
    list.forEach((l, i) => set_str(l.trim(), i < names.length ? field_name(names[i]) : ""));
}

/**
 * Make sure file is a file name with extension ext
 * @param {string} file File name
 * @param {string} ext Extension (include the .)
 * @returns {string}
 */
export function file_name(file = "", ext = "") {
    if (ext == "") {
        if (file.indexOf(".") >= 0) return file;
        else return file_name(file, ".txt");
    }
    else if (!ext.startsWith(".")) return file_name(file, "." + ext);
    else if (file == "") return "file" + ext;
    else if (file.endsWith(ext)) return file;
    else return file + ext;
}

/**
 * Make sure field is a field name starting with @
 * @param {string} field Field name
 * @param {boolean} add Whether to add @ or remove @
 * @returns {string}
 */
export function field_name(field = "", add = true) {
    field = String(field);
    if (add) {
        if (field == "") return "@canvas";
        else if (field.startsWith("@")) return field.trim();
        else return "@" + field.trim();
    }
    else {
        if (field == "") return "canvas";
        else if (field.startsWith("@")) return field.substring(1).trim();
        else return field.trim();
    }
}

/**
 * Copy or cut to clipboard
 * @param {string} field Input field string
 * @param {string} action Either copy or cut or paste
 * @returns {any}
 */
export function clipboard(field = "", action = "copy") {
    let elem = get_elem(field);
    if (elem != null) {
        if (action == "copy" || action == "cut") navigator.clipboard.writeText(get_str(field, "", true));
        else if (action == "cut") set_str("", field);
        else if (action == "paste") navigator.clipboard.readText().then(text => set_str(text, field));
    }
}

/**
 * Set cookies
 * @param {string} name Name
 * @param {string} value Value
 * @param {string} days Days to store 
 */
export function set_cookie(name = "cookie", value = "", days = "365") {
    let d = new Date();
    d.setTime(d.getTime() + Number(days) * 24 * 60 * 60 * 1000);
    let expires = "expires=" + d.toUTCString();
    document.cookie = name + "=" + value + ";" + expires + ";path=/";
}

/**
 * Get cookies
 * @param {string} name Name
 */
export function get_cookie(name = "cookie") {
    let cookie = decodeURIComponent(document.cookie);
    let list = cookie.split(";");
    let ind = -1;
    for (let li of list) {
        if (li.trim().startsWith(name + "=")) {
            ind = li.indexOf("=");
            return li.substring(ind + 1).trim();
        }
    }
    return "";
}

/**
 * Delete cookies
 * @param {string} name Name
 */
export function delete_cookie(name = "cookie") {
    if (name.trim()) set_cookie(name, "", "0");
    else {
        let cookie = decodeURIComponent(document.cookie);
        let list = cookie.split(";");
        let ind = -1;
        let current = "";
        for (let li of list) {
            current = "";
            ind = li.indexOf("=");
            if (ind > 0) current = li.substring(0, ind).trim();
            if (current) delete_cookie(current);
        }
    }
}

/**
 * Get the time in milliseconds
 * @param {boolean} date Whether to use performance now
 * @param {boolean} day Whether to include dates 
 * @returns 
 */
export function get_time(date = false, day = false) {
    if (date) return performance.now();
    else {
        let t = new Date();
        return t.getMilliseconds() + t.getSeconds() * 1000 + t.getMinutes() * 60000 + t.getHours() * 3600000 + (day ? t.getDate() * 86400000 : 0);
    }
}

/**
 * Call function stored in the page
 * @param {string} name Name
 */
export function fun_page(name) {
    let f = get_func(name);
    f();
}
//#endregion

//#region W3 stuff
export function w3_open() {
    let mySidebar = document.getElementById("mySidebar");
    let overlayBg = document.getElementById("myOverlay");
    if (mySidebar && overlayBg) {
        if (mySidebar.style.display === 'block') {
            mySidebar.style.display = 'none';
            overlayBg.style.display = "none";
        } else {
            mySidebar.style.display = 'block';
            overlayBg.style.display = "block";
        }
    }
}

export function w3_close() {
    let mySidebar = document.getElementById("mySidebar");
    let overlayBg = document.getElementById("myOverlay");
    if (mySidebar && overlayBg) {
        mySidebar.style.display = "none";
        overlayBg.style.display = "none";
    }
}

export function dark_mode() {
    let item = 1 - Number(localStorage.getItem("dark_mode") || "0");
    localStorage.setItem("dark_mode", String(item));
    if (item) document.body.classList.add("w3-theme-dark");
    else document.body.classList.remove("w3-theme-dark");
}

export function load_dark_mode() {
    let item = Number(localStorage.getItem("dark_mode") || "0");
    if (item) document.body.classList.add("w3-theme-dark");
    else document.body.classList.remove("w3-theme-dark");
}
//#endregion

//#region Text manipulation
/**
 * Check if a string ends with a
 * @param {string} s The string to be checked
 * @param {string|string[]} a The string prefix
 * @param {boolean} ignore Whether to ignore case
 * @param {number} from Where to start
 * @param {boolean} index Whether to return index
 * @returns {any}
 */
export function starts_with(s = "", a = "", ignore = false, from = 0, index = false) {
    if (is_vec(a)) {
        let check = 0;
        for (let i = 0; i < a.length; i++) {
            check = starts_with(s, a[i], ignore, from, true);
            if (check == 0) return (index ? i : a[i]);
        }
        return (index ? -1 : "");
    }
    else {
        if (typeof s != "string" || typeof a != "string") return starts_with(String(s), String(a), ignore);
        if (ignore) return starts_with(s.toLowerCase(), a.toLowerCase(), false);
        return s.startsWith(a, from) ? (index ? 0 : a) : (index ? -1 : "");
    }
}

/**
 * Check if a string ends with a
 * @param {string} s The string to be checked
 * @param {string|string[]} a The string suffix
 * @param {boolean} ignore Whether to ignore case
 * @param {number} from Where to start
 * @param {boolean} index Whether to return index
 * @returns {any}
 */
export function ends_with(s = "", a = " ", ignore = false, from = s.length, index = false) {
    if (is_vec(a)) {
        let check = 0;
        for (let i = 0; i < a.length; i++) {
            check = ends_with(s, a[i], ignore, from, true);
            if (check == 0) return (index ? i : a[i]);
        }
        return (index ? -1 : "");
    }
    else {
        if (typeof s != "string" || typeof a != "string") return ends_with(String(s), String(a), ignore, from, index);
        if (ignore) return ends_with(s.toLowerCase(), a.toLowerCase(), false, from, index);
        return s.endsWith(a, from) ? (index ? 0 : a) : (index ? -1 : "");
    }
}

/**
 * Check if a string contains a
 * @param {string} s The string to be checked
 * @param {string|string[]} a The string search
 * @param {boolean} ignore Whether to ignore case
 * @param {boolean} index Whether to return index
 * @returns {any}
 */
export function is_substring(s = "", a = "", ignore = false, index = false) {
    if (is_vec(a)) {
        let check = 0;
        for (let i = 0; i < a.length; i++) {
            check = is_substring(s, a[i], ignore, true);
            if (check == 0) return (index ? i : a[i]);
        }
        return (index ? -1 : "");
    }
    else {
        if (typeof s != "string" || typeof a != "string") return is_substring(String(s), String(a), ignore, index);
        if (ignore) return is_substring(s.toLowerCase(), a.toLowerCase(), false, index);
        return s.includes(a) ? (index ? 0 : a) : (index ? -1 : "");
    }
}

/**
 * Get the substring between oa and ob
 * @param {string} s The string
 * @param {string} oa Start
 * @param {string|string[]} ob End
 * @param {boolean} first First time oa or ob appears 
 * @param {boolean} complete If unmatched, whether to return remaining string
 * @returns {string}
 */
export function substring_between(s = "", oa = "", ob = "", first = true, complete = true) {
    let n = s.length;
    let start = first ? s.indexOf(oa) : s.lastIndexOf(oa);
    let end = first ? n : -1;
    let index = -1;
    if (is_vec(ob)) {
        for (let o of ob) {
            index = first ? s.indexOf(o) : s.lastIndexOf(o);
            if (index >= 0) end = first ? Math.min(index, end) : Math.max(index, end);
        }
    }
    else end = first ? s.indexOf(ob) : s.lastIndexOf(ob);
    if (end > n - 1) end = -1;
    let a = ((start < 0 && complete) ? "" : oa);
    let b = ((end < 0 && complete) ? "" : (is_vec(ob) ? ob[0] : ob));
    if (a == "" && b == "") return s;
    else if (a == "") return s.substring(0, end);
    else if (b == "") return s.substring(start < 0 ? n : start + oa.length, n);
    else return s.substring(start < 0 ? n : start + oa.length, end < 0 ? 0 : end);
}

/**
 * Split string with quotes, "a,b",c is split into two substrings instead of three.
 * @param {string} s The string
 * @param {string|string[]} p Separator
 * @param {string|string[]} l Left quote
 * @param {string|string[]} r Right quote
 * @param {string|string[]} e Trim
 * @returns {string[]}
 */
export function split(s = "", p = ",", l = "", r = "", e = "") {
    let str = "";
    if (!s) return [];
    else str = String(s);
    let left = is_vec(l) ? l : (l ? [l] : []);
    let right = is_vec(r) ? r : (r ? [r] : []);
    let sep = is_vec(p) ? p : (p ? [p] : [" "]);
    let stack = [];
    let list = [];
    let cur = 0;
    let start = 0;
    let n = str.length;
    let now = "";
    let ind = 0;
    while (cur < n) {
        now = starts_with(str, sep, false, cur);
        if (!stack.length && now) {
            list.push(str.substring(start, cur));
            cur += now.length;
            start = cur;
        }
        else {
            ind = starts_with(str, left, false, cur, true);
            if (stack.length) {
                now = starts_with(str, right[stack[stack.length - 1]], false, cur);
                if (now) {
                    stack.pop();
                    cur += now.length;
                }
                else if (ind >= 0) {
                    stack.push(ind);
                    cur += left[ind].length;
                }
                else cur++;
            }
            else if (ind >= 0) {
                stack.push(ind);
                cur += left[ind].length;
            }
            else cur++;
        }
    }
    list.push(str.substring(start));
    return e ? trim(list, e) : list;
}

/**
 * Left + join(s) + right
 * @param {string[]|number[]} s List of string
 * @param {string|string[]} p Separator 
 * @param {string} left Prefix
 * @param {string} right Suffix
 * @param {number} n Digits
 * @param {boolean} filter Whether to remove empty
 * @returns {any}
 */
export function join(s = [], p = "", left = "", right = "", n = -1, filter = false, after = 0) {
    let list = n >= 0 ? round(s, n) : s;
    let sep = is_vec(p) ? p : [p];
    if (filter) list = list.filter(li => li);
    return left + list.reduce((t, x, i) => ((i > 0) ? (t + sep[i % sep.length] + x) : x), "") + right;
}

/**
 * Check if string a is equal to b (b can be "*c", "c*", or "c")
 * @param {string} a Original
 * @param {string|string[]} b To be matched
 * @param {boolean} ignore Whether to ignore case
 * @param {string} wild Wild card character
 * @param {boolean} match Whether to match length
 * @returns {boolean}
 */
export function str_equal(a = "", b = "", ignore = false, wild = "*", match = false) {
    if (is_vec(b)) return b.reduce((s, bi) => s || str_equal(a, bi, ignore, wild, match), false);
    else {
        let c = ignore ? a.toLowerCase() : a;
        let d = ignore ? b.toLowerCase() : b;
        if (match) {
            if (a.length != b.length) return false;
            else {
                for (let i = 0; i < a.length; i++) {
                    if (b.charAt(i) != wild && a.charAt(i) != b.charAt(i)) return false;
                }
            }
            return true
        }
        else {
            let s = d.startsWith(wild);
            let e = d.endsWith(wild);
            if (s && e) return c.includes(d.substring(1, d.length - 1));
            else if (s) return c.endsWith(d.substring(1));
            else if (e) return c.startsWith(d.substring(0, d.length - 1));
            else return c == d;
        }
    }
}

/**
 * Join field names with _ and remove blanks
 * @param {string|string[]} s List of texts
 * @returns {string}
 */
export function field_join(s = []) {
    let out = "";
    if (is_vec(s)) {
        out = join(s, "_", "", "", -1, true);
        if (s.length <= 1 || s[0] == "") out = "_" + out;
    }
    else {
        if (s == "") out = "";
        else out = "_" + s;
    }
    return out;
}

/**
 * Split string with quotes
 * @param {string} s The string
 * @param {string|string[]} p Separator
 * @param {string|string[]} e Replace
 * @returns 
 */
export function split_join(s = "", p = ",", e = "") {
    let str = "";
    if (!s) return "";
    else str = String(s);
    let sep = is_vec(p) ? p : [p];
    let rep = is_vec(e) ? e : [e];
    let list = "";
    let cur = 0;
    let start = 0;
    let n = str.length;
    let ind = 0;
    while (cur < n) {
        ind = starts_with(str, sep, false, cur, true);
        if (ind >= 0) {
            list += str.substring(start, cur) + rep[ind % rep.length];
            cur += Math.max(sep[ind].length, 1);
            start = cur;
        }
        else cur++;
    }
    list += str.substring(start);
    return list;
}

/**
 * Replace from by tto in the string input
 * @param {string} input Input field name
 * @param {string|string[]} from The string to be replaced or field name
 * @param {string|string[]} tto The string replacing it or field name
 * @param {boolean} match Whether to match  
 * @returns {any}
 */
export function replace(input = "", from = "", tto = "", match = from.length == tto.length) {
    if (is_vec(from) && is_vec(tto) && match) return split_join(input, from, tto);
    else return join(split(input, from), tto);
}

/**
 * Replace from by tto in the string input
 * @param {string} input Input field name
 * @param {string} from The string to be replaced or field name
 * @param {number} tto The starting number replacing it or field name
 * @param {number} byy The increment of the number
 * @param {number} eve Increment every eve times
 * @returns {any}
 */
export function replace_seq(input = "", from = "", tto = 1, byy = 1, eve = 1) {
    let list = input.split(from);
    let every = Math.floor(Math.abs(eve));
    let output = list.reduce((s, c, i) => i > 0 ? s + (tto + byy * (Math.floor((i - 1) / every))) + c : s + c, "");
    return output;
}

/**
 * Replace \n by newline
 * @param {string} s String
 * @returns {string}
 */
export function replace_slash(s, list = "nt") {
    if (list.trim() == "") return s;
    let rep = [];
    let ret = [];
    if (list.includes("n")) {
        rep.push("\\n");
        ret.push("\n");
    }
    if (list.includes("t")) {
        rep.push("\\t");
        ret.push("\t");
    }
    return replace(s, rep, ret);
}

/**
 * Get emoji from https://github.com/ikatyang/emoji-cheat-sheet/blob/master/README.md
 * @param {string|string[]} text
 * @returns {string}
 */
export function get_emoji(text = "") {
    if (is_vec(text)) {
        let e = "";
        for (let t of text) {
            e = get_emoji(t);
            if (e) return e;
        }
        return "";
    }
    else {
        let list = get_global("def", "emoji");
        if (!list) {
            let def = { a: 0x1F170, ab: 0x1F18E, abacus: 0x1F9EE, abc: 0x1F524, abcd: 0x1F521, accept: 0x1F251, accordion: 0x1FA97, adhesive_bandage: 0x1FA79, adult: 0x1F9D1, aerial_tramway: 0x1F6A1, afghanistan: 0x1F1E6, airplane: 0x2708, aland_islands: 0x1F1E6, alarm_clock: 0x23F0, albania: 0x1F1E6, alembic: 0x2697, algeria: 0x1F1E9, alien: 0x1F47D, ambulance: 0x1F691, american_samoa: 0x1F1E6, amphora: 0x1F3FA, anatomical_heart: 0x1FAC0, anchor: 0x2693, andorra: 0x1F1E6, angel: 0x1F47C, anger: 0x1F4A2, angola: 0x1F1E6, angry: 0x1F620, anguilla: 0x1F1E6, anguished: 0x1F627, ant: 0x1F41C, antarctica: 0x1F1E6, antigua_barbuda: 0x1F1E6, apple: 0x1F34E, aquarius: 0x2652, argentina: 0x1F1E6, aries: 0x2648, armenia: 0x1F1E6, arrow_backward: 0x25C0, arrow_double_down: 0x23EC, arrow_double_up: 0x23EB, arrow_down: 0x2B07, arrow_down_small: 0x1F53D, arrow_forward: 0x25B6, arrow_heading_down: 0x2935, arrow_heading_up: 0x2934, arrow_left: 0x2B05, arrow_lower_left: 0x2199, arrow_lower_right: 0x2198, arrow_right: 0x27A1, arrow_right_hook: 0x21AA, arrow_up: 0x2B06, arrow_up_down: 0x2195, arrow_up_small: 0x1F53C, arrow_upper_left: 0x2196, arrow_upper_right: 0x2197, arrows_clockwise: 0x1F503, arrows_counterclockwise: 0x1F504, art: 0x1F3A8, articulated_lorry: 0x1F69B, artificial_satellite: 0x1F6F0, artist: 0x1F9D1, aruba: 0x1F1E6, ascension_island: 0x1F1E6, asterisk: 0x002A, astonished: 0x1F632, astronaut: 0x1F9D1, athletic_shoe: 0x1F45F, atm: 0x1F3E7, atom_symbol: 0x269B, australia: 0x1F1E6, austria: 0x1F1E6, auto_rickshaw: 0x1F6FA, avocado: 0x1F951, axe: 0x1FA93, azerbaijan: 0x1F1E6, b: 0x1F171, baby: 0x1F476, baby_bottle: 0x1F37C, baby_chick: 0x1F424, baby_symbol: 0x1F6BC, back: 0x1F519, bacon: 0x1F953, badger: 0x1F9A1, badminton: 0x1F3F8, bagel: 0x1F96F, baggage_claim: 0x1F6C4, baguette_bread: 0x1F956, bahamas: 0x1F1E7, bahrain: 0x1F1E7, balance_scale: 0x2696, bald_man: 0x1F468, bald_woman: 0x1F469, ballet_shoes: 0x1FA70, balloon: 0x1F388, ballot_box: 0x1F5F3, ballot_box_with_check: 0x2611, bamboo: 0x1F38D, banana: 0x1F34C, bangbang: 0x203C, bangladesh: 0x1F1E7, banjo: 0x1FA95, bank: 0x1F3E6, bar_chart: 0x1F4CA, barbados: 0x1F1E7, barber: 0x1F488, baseball: 0x26BE, basket: 0x1F9FA, basketball: 0x1F3C0, basketball_man: 0x26F9, basketball_woman: 0x26F9, bat: 0x1F987, bath: 0x1F6C0, bathtub: 0x1F6C1, battery: 0x1F50B, beach_umbrella: 0x1F3D6, beans: 0x1FAD8, bear: 0x1F43B, bearded_person: 0x1F9D4, beaver: 0x1F9AB, bed: 0x1F6CF, bee: 0x1F41D, beer: 0x1F37A, beers: 0x1F37B, beetle: 0x1FAB2, beginner: 0x1F530, belarus: 0x1F1E7, belgium: 0x1F1E7, belize: 0x1F1E7, bell: 0x1F514, bell_pepper: 0x1FAD1, bellhop_bell: 0x1F6CE, benin: 0x1F1E7, bento: 0x1F371, bermuda: 0x1F1E7, beverage_box: 0x1F9C3, bhutan: 0x1F1E7, bicyclist: 0x1F6B4, bike: 0x1F6B2, biking_man: 0x1F6B4, biking_woman: 0x1F6B4, bikini: 0x1F459, billed_cap: 0x1F9E2, biohazard: 0x2623, bird: 0x1F426, birthday: 0x1F382, bison: 0x1F9AC, biting_lip: 0x1FAE6, black_bird: 0x1F426, black_cat: 0x1F408, black_circle: 0x26AB, black_flag: 0x1F3F4, black_heart: 0x1F5A4, black_joker: 0x1F0CF, black_large_square: 0x2B1B, black_medium_small_square: 0x25FE, black_medium_square: 0x25FC, black_nib: 0x2712, black_small_square: 0x25AA, black_square_button: 0x1F532, blond_haired_man: 0x1F471, blond_haired_person: 0x1F471, blond_haired_woman: 0x1F471, blonde_woman: 0x1F471, blossom: 0x1F33C, blowfish: 0x1F421, blue_book: 0x1F4D8, blue_car: 0x1F699, blue_heart: 0x1F499, blue_square: 0x1F7E6, blueberries: 0x1FAD0, blush: 0x1F60A, boar: 0x1F417, boat: 0x26F5, bolivia: 0x1F1E7, bomb: 0x1F4A3, bone: 0x1F9B4, book: 0x1F4D6, bookmark: 0x1F516, bookmark_tabs: 0x1F4D1, books: 0x1F4DA, boom: 0x1F4A5, boomerang: 0x1FA83, boot: 0x1F462, bosnia_herzegovina: 0x1F1E7, botswana: 0x1F1E7, bouncing_ball_man: 0x26F9, bouncing_ball_person: 0x26F9, bouncing_ball_woman: 0x26F9, bouquet: 0x1F490, bouvet_island: 0x1F1E7, bow: 0x1F647, bow_and_arrow: 0x1F3F9, bowing_man: 0x1F647, bowing_woman: 0x1F647, bowl_with_spoon: 0x1F963, bowling: 0x1F3B3, boxing_glove: 0x1F94A, boy: 0x1F466, brain: 0x1F9E0, brazil: 0x1F1E7, bread: 0x1F35E, breast_feeding: 0x1F931, bricks: 0x1F9F1, bride_with_veil: 0x1F470, bridge_at_night: 0x1F309, briefcase: 0x1F4BC, british_indian_ocean_territory: 0x1F1EE, british_virgin_islands: 0x1F1FB, broccoli: 0x1F966, broken_heart: 0x1F494, broom: 0x1F9F9, brown_circle: 0x1F7E4, brown_heart: 0x1F90E, brown_square: 0x1F7EB, brunei: 0x1F1E7, bubble_tea: 0x1F9CB, bubbles: 0x1FAE7, bucket: 0x1FAA3, bug: 0x1F41B, building_construction: 0x1F3D7, bulb: 0x1F4A1, bulgaria: 0x1F1E7, bullettrain_front: 0x1F685, bullettrain_side: 0x1F684, burkina_faso: 0x1F1E7, burrito: 0x1F32F, burundi: 0x1F1E7, bus: 0x1F68C, business_suit_levitating: 0x1F574, busstop: 0x1F68F, bust_in_silhouette: 0x1F464, busts_in_silhouette: 0x1F465, butter: 0x1F9C8, butterfly: 0x1F98B, cactus: 0x1F335, cake: 0x1F370, calendar: 0x1F4C6, call_me_hand: 0x1F919, calling: 0x1F4F2, cambodia: 0x1F1F0, camel: 0x1F42B, camera: 0x1F4F7, camera_flash: 0x1F4F8, cameroon: 0x1F1E8, camping: 0x1F3D5, canada: 0x1F1E8, canary_islands: 0x1F1EE, cancer: 0x264B, candle: 0x1F56F, candy: 0x1F36C, canned_food: 0x1F96B, canoe: 0x1F6F6, cape_verde: 0x1F1E8, capital_abcd: 0x1F520, capricorn: 0x2651, car: 0x1F697, card_file_box: 0x1F5C3, card_index: 0x1F4C7, card_index_dividers: 0x1F5C2, caribbean_netherlands: 0x1F1E7, carousel_horse: 0x1F3A0, carpentry_saw: 0x1FA9A, carrot: 0x1F955, cartwheeling: 0x1F938, cat: 0x1F431, cat2: 0x1F408, cayman_islands: 0x1F1F0, cd: 0x1F4BF, central_african_republic: 0x1F1E8, ceuta_melilla: 0x1F1EA, chad: 0x1F1F9, chains: 0x26D3, chair: 0x1FA91, champagne: 0x1F37E, chart: 0x1F4B9, chart_with_downwards_trend: 0x1F4C9, chart_with_upwards_trend: 0x1F4C8, checkered_flag: 0x1F3C1, cheese: 0x1F9C0, cherries: 0x1F352, cherry_blossom: 0x1F338, chess_pawn: 0x265F, chestnut: 0x1F330, chicken: 0x1F414, child: 0x1F9D2, children_crossing: 0x1F6B8, chile: 0x1F1E8, chipmunk: 0x1F43F, chocolate_bar: 0x1F36B, chopsticks: 0x1F962, christmas_island: 0x1F1E8, christmas_tree: 0x1F384, church: 0x26EA, cinema: 0x1F3A6, circus_tent: 0x1F3AA, city_sunrise: 0x1F307, city_sunset: 0x1F306, cityscape: 0x1F3D9, cl: 0x1F191, clamp: 0x1F5DC, clap: 0x1F44F, clapper: 0x1F3AC, classical_building: 0x1F3DB, climbing: 0x1F9D7, climbing_man: 0x1F9D7, climbing_woman: 0x1F9D7, clinking_glasses: 0x1F942, clipboard: 0x1F4CB, clipperton_island: 0x1F1E8, clock1: 0x1F550, clock10: 0x1F559, clock1030: 0x1F565, clock11: 0x1F55A, clock1130: 0x1F566, clock12: 0x1F55B, clock1230: 0x1F567, clock130: 0x1F55C, clock2: 0x1F551, clock230: 0x1F55D, clock3: 0x1F552, clock330: 0x1F55E, clock4: 0x1F553, clock430: 0x1F55F, clock5: 0x1F554, clock530: 0x1F560, clock6: 0x1F555, clock630: 0x1F561, clock7: 0x1F556, clock730: 0x1F562, clock8: 0x1F557, clock830: 0x1F563, clock9: 0x1F558, clock930: 0x1F564, closed_book: 0x1F4D5, closed_lock_with_key: 0x1F510, closed_umbrella: 0x1F302, cloud: 0x2601, cloud_with_lightning: 0x1F329, cloud_with_lightning_and_rain: 0x26C8, cloud_with_rain: 0x1F327, cloud_with_snow: 0x1F328, clown_face: 0x1F921, clubs: 0x2663, cn: 0x1F1E8, coat: 0x1F9E5, cockroach: 0x1FAB3, cocktail: 0x1F378, coconut: 0x1F965, cocos_islands: 0x1F1E8, coffee: 0x2615, coffin: 0x26B0, coin: 0x1FA99, cold_face: 0x1F976, cold_sweat: 0x1F630, collision: 0x1F4A5, colombia: 0x1F1E8, comet: 0x2604, comoros: 0x1F1F0, compass: 0x1F9ED, computer: 0x1F4BB, computer_mouse: 0x1F5B1, confetti_ball: 0x1F38A, confounded: 0x1F616, confused: 0x1F615, congo_brazzaville: 0x1F1E8, congo_kinshasa: 0x1F1E8, congratulations: 0x3297, construction: 0x1F6A7, construction_worker: 0x1F477, construction_worker_man: 0x1F477, construction_worker_woman: 0x1F477, control_knobs: 0x1F39B, convenience_store: 0x1F3EA, cook: 0x1F9D1, cook_islands: 0x1F1E8, cookie: 0x1F36A, cool: 0x1F192, cop: 0x1F46E, copyright: 0x00A9, coral: 0x1FAB8, corn: 0x1F33D, costa_rica: 0x1F1E8, cote_divoire: 0x1F1E8, couch_and_lamp: 0x1F6CB, couple: 0x1F46B, couple_with_heart: 0x1F491, couple_with_heart_man_man: 0x1F468, couple_with_heart_woman_man: 0x1F469, couple_with_heart_woman_woman: 0x1F469, couplekiss: 0x1F48F, couplekiss_man_man: 0x1F468, couplekiss_man_woman: 0x1F469, couplekiss_woman_woman: 0x1F469, cow: 0x1F42E, cow2: 0x1F404, cowboy_hat_face: 0x1F920, crab: 0x1F980, crayon: 0x1F58D, credit_card: 0x1F4B3, crescent_moon: 0x1F319, cricket: 0x1F997, cricket_game: 0x1F3CF, croatia: 0x1F1ED, crocodile: 0x1F40A, croissant: 0x1F950, crossed_fingers: 0x1F91E, crossed_flags: 0x1F38C, crossed_swords: 0x2694, crown: 0x1F451, crutch: 0x1FA7C, cry: 0x1F622, crying_cat_face: 0x1F63F, crystal_ball: 0x1F52E, cuba: 0x1F1E8, cucumber: 0x1F952, cup_with_straw: 0x1F964, cupcake: 0x1F9C1, cupid: 0x1F498, curacao: 0x1F1E8, curling_stone: 0x1F94C, curly_haired_man: 0x1F468, curly_haired_woman: 0x1F469, curly_loop: 0x27B0, currency_exchange: 0x1F4B1, curry: 0x1F35B, cursing_face: 0x1F92C, custard: 0x1F36E, customs: 0x1F6C3, cut_of_meat: 0x1F969, cyclone: 0x1F300, cyprus: 0x1F1E8, czech_republic: 0x1F1E8, dagger: 0x1F5E1, dancer: 0x1F483, dancers: 0x1F46F, dancing_men: 0x1F46F, dancing_women: 0x1F46F, dango: 0x1F361, dark_sunglasses: 0x1F576, dart: 0x1F3AF, dash: 0x1F4A8, date: 0x1F4C5, de: 0x1F1E9, deaf_man: 0x1F9CF, deaf_person: 0x1F9CF, deaf_woman: 0x1F9CF, deciduous_tree: 0x1F333, deer: 0x1F98C, denmark: 0x1F1E9, department_store: 0x1F3EC, derelict_house: 0x1F3DA, desert: 0x1F3DC, desert_island: 0x1F3DD, desktop_computer: 0x1F5A5, detective: 0x1F575, diamond_shape_with_a_dot_inside: 0x1F4A0, diamonds: 0x2666, diego_garcia: 0x1F1E9, disappointed: 0x1F61E, disappointed_relieved: 0x1F625, disguised_face: 0x1F978, diving_mask: 0x1F93F, diya_lamp: 0x1FA94, dizzy: 0x1F4AB, dizzy_face: 0x1F635, djibouti: 0x1F1E9, dna: 0x1F9EC, do_not_litter: 0x1F6AF, dodo: 0x1F9A4, dog: 0x1F436, dog2: 0x1F415, dollar: 0x1F4B5, dolls: 0x1F38E, dolphin: 0x1F42C, dominica: 0x1F1E9, dominican_republic: 0x1F1E9, donkey: 0x1FACF, door: 0x1F6AA, dotted_line_face: 0x1FAE5, doughnut: 0x1F369, dove: 0x1F54A, dragon: 0x1F409, dragon_face: 0x1F432, dress: 0x1F457, dromedary_camel: 0x1F42A, drooling_face: 0x1F924, drop_of_blood: 0x1FA78, droplet: 0x1F4A7, drum: 0x1F941, duck: 0x1F986, dumpling: 0x1F95F, dvd: 0x1F4C0, e_mail: 0x1F4E7, eagle: 0x1F985, ear: 0x1F442, ear_of_rice: 0x1F33E, ear_with_hearing_aid: 0x1F9BB, earth_africa: 0x1F30D, earth_americas: 0x1F30E, earth_asia: 0x1F30F, ecuador: 0x1F1EA, egg: 0x1F95A, eggplant: 0x1F346, egypt: 0x1F1EA, eight: 0x0038, eight_pointed_black_star: 0x2734, eight_spoked_asterisk: 0x2733, eject_button: 0x23CF, el_salvador: 0x1F1F8, electric_plug: 0x1F50C, elephant: 0x1F418, elevator: 0x1F6D7, elf: 0x1F9DD, elf_man: 0x1F9DD, elf_woman: 0x1F9DD, email: 0x1F4E7, empty_nest: 0x1FAB9, end: 0x1F51A, england: 0x1F3F4, envelope: 0x2709, envelope_with_arrow: 0x1F4E9, equatorial_guinea: 0x1F1EC, eritrea: 0x1F1EA, es: 0x1F1EA, estonia: 0x1F1EA, ethiopia: 0x1F1EA, eu: 0x1F1EA, euro: 0x1F4B6, european_castle: 0x1F3F0, european_post_office: 0x1F3E4, european_union: 0x1F1EA, evergreen_tree: 0x1F332, exclamation: 0x2757, exploding_head: 0x1F92F, expressionless: 0x1F611, eye: 0x1F441, eye_speech_bubble: 0x1F441, eyeglasses: 0x1F453, eyes: 0x1F440, face_exhaling: 0x1F62E, face_holding_back_tears: 0x1F979, face_in_clouds: 0x1F636, face_with_diagonal_mouth: 0x1FAE4, face_with_head_bandage: 0x1F915, face_with_open_eyes_and_hand_over_mouth: 0x1FAE2, face_with_peeking_eye: 0x1FAE3, face_with_spiral_eyes: 0x1F635, face_with_thermometer: 0x1F912, facepalm: 0x1F926, facepunch: 0x1F44A, factory: 0x1F3ED, factory_worker: 0x1F9D1, fairy: 0x1F9DA, fairy_man: 0x1F9DA, fairy_woman: 0x1F9DA, falafel: 0x1F9C6, falkland_islands: 0x1F1EB, fallen_leaf: 0x1F342, family: 0x1F46A, family_man_boy: 0x1F468, family_man_boy_boy: 0x1F468, family_man_girl: 0x1F468, family_man_girl_boy: 0x1F468, family_man_girl_girl: 0x1F468, family_man_man_boy: 0x1F468, family_man_man_boy_boy: 0x1F468, family_man_man_girl: 0x1F468, family_man_man_girl_boy: 0x1F468, family_man_man_girl_girl: 0x1F468, family_man_woman_boy: 0x1F468, family_man_woman_boy_boy: 0x1F468, family_man_woman_girl: 0x1F468, family_man_woman_girl_boy: 0x1F468, family_man_woman_girl_girl: 0x1F468, family_woman_boy: 0x1F469, family_woman_boy_boy: 0x1F469, family_woman_girl: 0x1F469, family_woman_girl_boy: 0x1F469, family_woman_girl_girl: 0x1F469, family_woman_woman_boy: 0x1F469, family_woman_woman_boy_boy: 0x1F469, family_woman_woman_girl: 0x1F469, family_woman_woman_girl_boy: 0x1F469, family_woman_woman_girl_girl: 0x1F469, farmer: 0x1F9D1, faroe_islands: 0x1F1EB, fast_forward: 0x23E9, fax: 0x1F4E0, fearful: 0x1F628, feather: 0x1FAB6, feet: 0x1F43E, female_detective: 0x1F575, female_sign: 0x2640, ferris_wheel: 0x1F3A1, ferry: 0x26F4, field_hockey: 0x1F3D1, fiji: 0x1F1EB, file_cabinet: 0x1F5C4, file_folder: 0x1F4C1, film_projector: 0x1F4FD, film_strip: 0x1F39E, finland: 0x1F1EB, fire: 0x1F525, fire_engine: 0x1F692, fire_extinguisher: 0x1F9EF, firecracker: 0x1F9E8, firefighter: 0x1F9D1, fireworks: 0x1F386, first_quarter_moon: 0x1F313, first_quarter_moon_with_face: 0x1F31B, fish: 0x1F41F, fish_cake: 0x1F365, fishing_pole_and_fish: 0x1F3A3, fist: 0x270A, fist_left: 0x1F91B, fist_oncoming: 0x1F44A, fist_raised: 0x270A, fist_right: 0x1F91C, five: 0x0035, flags: 0x1F38F, flamingo: 0x1F9A9, flashlight: 0x1F526, flat_shoe: 0x1F97F, flatbread: 0x1FAD3, fleur_de_lis: 0x269C, flight_arrival: 0x1F6EC, flight_departure: 0x1F6EB, flipper: 0x1F42C, floppy_disk: 0x1F4BE, flower_playing_cards: 0x1F3B4, flushed: 0x1F633, flute: 0x1FA88, fly: 0x1FAB0, flying_disc: 0x1F94F, flying_saucer: 0x1F6F8, fog: 0x1F32B, foggy: 0x1F301, folding_hand_fan: 0x1FAAD, fondue: 0x1FAD5, foot: 0x1F9B6, football: 0x1F3C8, footprints: 0x1F463, fork_and_knife: 0x1F374, fortune_cookie: 0x1F960, fountain: 0x26F2, fountain_pen: 0x1F58B, four: 0x0034, four_leaf_clover: 0x1F340, fox_face: 0x1F98A, fr: 0x1F1EB, framed_picture: 0x1F5BC, free: 0x1F193, french_guiana: 0x1F1EC, french_polynesia: 0x1F1F5, french_southern_territories: 0x1F1F9, fried_egg: 0x1F373, fried_shrimp: 0x1F364, fries: 0x1F35F, frog: 0x1F438, frowning: 0x1F626, frowning_face: 0x2639, frowning_man: 0x1F64D, frowning_person: 0x1F64D, frowning_woman: 0x1F64D, fu: 0x1F595, fuelpump: 0x26FD, full_moon: 0x1F315, full_moon_with_face: 0x1F31D, funeral_urn: 0x26B1, gabon: 0x1F1EC, gambia: 0x1F1EC, game_die: 0x1F3B2, garlic: 0x1F9C4, gb: 0x1F1EC, gear: 0x2699, gem: 0x1F48E, gemini: 0x264A, genie: 0x1F9DE, genie_man: 0x1F9DE, genie_woman: 0x1F9DE, georgia: 0x1F1EC, ghana: 0x1F1EC, ghost: 0x1F47B, gibraltar: 0x1F1EC, gift: 0x1F381, gift_heart: 0x1F49D, ginger_root: 0x1FADA, giraffe: 0x1F992, girl: 0x1F467, globe_with_meridians: 0x1F310, gloves: 0x1F9E4, goal_net: 0x1F945, goat: 0x1F410, goggles: 0x1F97D, golf: 0x26F3, golfing: 0x1F3CC, golfing_man: 0x1F3CC, golfing_woman: 0x1F3CC, goose: 0x1FABF, gorilla: 0x1F98D, grapes: 0x1F347, greece: 0x1F1EC, green_apple: 0x1F34F, green_book: 0x1F4D7, green_circle: 0x1F7E2, green_heart: 0x1F49A, green_salad: 0x1F957, green_square: 0x1F7E9, greenland: 0x1F1EC, grenada: 0x1F1EC, grey_exclamation: 0x2755, grey_heart: 0x1FA76, grey_question: 0x2754, grimacing: 0x1F62C, grin: 0x1F601, grinning: 0x1F600, guadeloupe: 0x1F1EC, guam: 0x1F1EC, guard: 0x1F482, guardsman: 0x1F482, guardswoman: 0x1F482, guatemala: 0x1F1EC, guernsey: 0x1F1EC, guide_dog: 0x1F9AE, guinea: 0x1F1EC, guinea_bissau: 0x1F1EC, guitar: 0x1F3B8, gun: 0x1F52B, guyana: 0x1F1EC, hair_pick: 0x1FAAE, haircut: 0x1F487, haircut_man: 0x1F487, haircut_woman: 0x1F487, haiti: 0x1F1ED, hamburger: 0x1F354, hammer: 0x1F528, hammer_and_pick: 0x2692, hammer_and_wrench: 0x1F6E0, hamsa: 0x1FAAC, hamster: 0x1F439, hand: 0x270B, hand_over_mouth: 0x1F92D, hand_with_index_finger_and_thumb_crossed: 0x1FAF0, handbag: 0x1F45C, handball_person: 0x1F93E, handshake: 0x1F91D, hankey: 0x1F4A9, hash: 0x0023, hatched_chick: 0x1F425, hatching_chick: 0x1F423, headphones: 0x1F3A7, headstone: 0x1FAA6, health_worker: 0x1F9D1, hear_no_evil: 0x1F649, heard_mcdonald_islands: 0x1F1ED, heart: 0x2764, heart_decoration: 0x1F49F, heart_eyes: 0x1F60D, heart_eyes_cat: 0x1F63B, heart_hands: 0x1FAF6, heart_on_fire: 0x2764, heartbeat: 0x1F493, heartpulse: 0x1F497, hearts: 0x2665, heavy_check_mark: 0x2714, heavy_division_sign: 0x2797, heavy_dollar_sign: 0x1F4B2, heavy_equals_sign: 0x1F7F0, heavy_exclamation_mark: 0x2757, heavy_heart_exclamation: 0x2763, heavy_minus_sign: 0x2796, heavy_multiplication_x: 0x2716, heavy_plus_sign: 0x2795, hedgehog: 0x1F994, helicopter: 0x1F681, herb: 0x1F33F, hibiscus: 0x1F33A, high_brightness: 0x1F506, high_heel: 0x1F460, hiking_boot: 0x1F97E, hindu_temple: 0x1F6D5, hippopotamus: 0x1F99B, hocho: 0x1F52A, hole: 0x1F573, honduras: 0x1F1ED, honey_pot: 0x1F36F, honeybee: 0x1F41D, hong_kong: 0x1F1ED, hook: 0x1FA9D, horse: 0x1F434, horse_racing: 0x1F3C7, hospital: 0x1F3E5, hot_face: 0x1F975, hot_pepper: 0x1F336, hotdog: 0x1F32D, hotel: 0x1F3E8, hotsprings: 0x2668, hourglass: 0x231B, hourglass_flowing_sand: 0x23F3, house: 0x1F3E0, house_with_garden: 0x1F3E1, houses: 0x1F3D8, hugs: 0x1F917, hungary: 0x1F1ED, hushed: 0x1F62F, hut: 0x1F6D6, hyacinth: 0x1FABB, ice_cream: 0x1F368, ice_cube: 0x1F9CA, ice_hockey: 0x1F3D2, ice_skate: 0x26F8, icecream: 0x1F366, iceland: 0x1F1EE, id: 0x1F194, identification_card: 0x1FAAA, ideograph_advantage: 0x1F250, imp: 0x1F47F, inbox_tray: 0x1F4E5, incoming_envelope: 0x1F4E8, index_pointing_at_the_viewer: 0x1FAF5, india: 0x1F1EE, indonesia: 0x1F1EE, infinity: 0x267E, information_desk_person: 0x1F481, information_source: 0x2139, innocent: 0x1F607, interrobang: 0x2049, iphone: 0x1F4F1, iran: 0x1F1EE, iraq: 0x1F1EE, ireland: 0x1F1EE, isle_of_man: 0x1F1EE, israel: 0x1F1EE, it: 0x1F1EE, izakaya_lantern: 0x1F3EE, jack_o_lantern: 0x1F383, jamaica: 0x1F1EF, japan: 0x1F5FE, japanese_castle: 0x1F3EF, japanese_goblin: 0x1F47A, japanese_ogre: 0x1F479, jar: 0x1FAD9, jeans: 0x1F456, jellyfish: 0x1FABC, jersey: 0x1F1EF, jigsaw: 0x1F9E9, jordan: 0x1F1EF, joy: 0x1F602, joy_cat: 0x1F639, joystick: 0x1F579, jp: 0x1F1EF, judge: 0x1F9D1, juggling_person: 0x1F939, kaaba: 0x1F54B, kangaroo: 0x1F998, kazakhstan: 0x1F1F0, kenya: 0x1F1F0, key: 0x1F511, keyboard: 0x2328, keycap_ten: 0x1F51F, khanda: 0x1FAAF, kick_scooter: 0x1F6F4, kimono: 0x1F458, kiribati: 0x1F1F0, kiss: 0x1F48B, kissing: 0x1F617, kissing_cat: 0x1F63D, kissing_closed_eyes: 0x1F61A, kissing_heart: 0x1F618, kissing_smiling_eyes: 0x1F619, kite: 0x1FA81, kiwi_fruit: 0x1F95D, kneeling_man: 0x1F9CE, kneeling_person: 0x1F9CE, kneeling_woman: 0x1F9CE, knife: 0x1F52A, knot: 0x1FAA2, koala: 0x1F428, koko: 0x1F201, kosovo: 0x1F1FD, kr: 0x1F1F0, kuwait: 0x1F1F0, kyrgyzstan: 0x1F1F0, lab_coat: 0x1F97C, label: 0x1F3F7, lacrosse: 0x1F94D, ladder: 0x1FA9C, lady_beetle: 0x1F41E, lantern: 0x1F3EE, laos: 0x1F1F1, large_blue_circle: 0x1F535, large_blue_diamond: 0x1F537, large_orange_diamond: 0x1F536, last_quarter_moon: 0x1F317, last_quarter_moon_with_face: 0x1F31C, latin_cross: 0x271D, latvia: 0x1F1F1, laughing: 0x1F606, leafy_green: 0x1F96C, leaves: 0x1F343, lebanon: 0x1F1F1, ledger: 0x1F4D2, left_luggage: 0x1F6C5, left_right_arrow: 0x2194, left_speech_bubble: 0x1F5E8, leftwards_arrow_with_hook: 0x21A9, leftwards_hand: 0x1FAF2, leftwards_pushing_hand: 0x1FAF7, leg: 0x1F9B5, lemon: 0x1F34B, leo: 0x264C, leopard: 0x1F406, lesotho: 0x1F1F1, level_slider: 0x1F39A, liberia: 0x1F1F1, libra: 0x264E, libya: 0x1F1F1, liechtenstein: 0x1F1F1, light_blue_heart: 0x1FA75, light_rail: 0x1F688, link: 0x1F517, lion: 0x1F981, lips: 0x1F444, lipstick: 0x1F484, lithuania: 0x1F1F1, lizard: 0x1F98E, llama: 0x1F999, lobster: 0x1F99E, lock: 0x1F512, lock_with_ink_pen: 0x1F50F, lollipop: 0x1F36D, long_drum: 0x1FA98, loop: 0x27BF, lotion_bottle: 0x1F9F4, lotus: 0x1FAB7, lotus_position: 0x1F9D8, lotus_position_man: 0x1F9D8, lotus_position_woman: 0x1F9D8, loud_sound: 0x1F50A, loudspeaker: 0x1F4E2, love_hotel: 0x1F3E9, love_letter: 0x1F48C, love_you_gesture: 0x1F91F, low_battery: 0x1FAAB, low_brightness: 0x1F505, luggage: 0x1F9F3, lungs: 0x1FAC1, luxembourg: 0x1F1F1, lying_face: 0x1F925, m: 0x24C2, macau: 0x1F1F2, macedonia: 0x1F1F2, madagascar: 0x1F1F2, mag: 0x1F50D, mag_right: 0x1F50E, mage: 0x1F9D9, mage_man: 0x1F9D9, mage_woman: 0x1F9D9, magic_wand: 0x1FA84, magnet: 0x1F9F2, mahjong: 0x1F004, mailbox: 0x1F4EB, mailbox_closed: 0x1F4EA, mailbox_with_mail: 0x1F4EC, mailbox_with_no_mail: 0x1F4ED, malawi: 0x1F1F2, malaysia: 0x1F1F2, maldives: 0x1F1F2, male_detective: 0x1F575, male_sign: 0x2642, mali: 0x1F1F2, malta: 0x1F1F2, mammoth: 0x1F9A3, man: 0x1F468, man_artist: 0x1F468, man_astronaut: 0x1F468, man_beard: 0x1F9D4, man_cartwheeling: 0x1F938, man_cook: 0x1F468, man_dancing: 0x1F57A, man_facepalming: 0x1F926, man_factory_worker: 0x1F468, man_farmer: 0x1F468, man_feeding_baby: 0x1F468, man_firefighter: 0x1F468, man_health_worker: 0x1F468, man_in_manual_wheelchair: 0x1F468, man_in_motorized_wheelchair: 0x1F468, man_in_tuxedo: 0x1F935, man_judge: 0x1F468, man_juggling: 0x1F939, man_mechanic: 0x1F468, man_office_worker: 0x1F468, man_pilot: 0x1F468, man_playing_handball: 0x1F93E, man_playing_water_polo: 0x1F93D, man_scientist: 0x1F468, man_shrugging: 0x1F937, man_singer: 0x1F468, man_student: 0x1F468, man_teacher: 0x1F468, man_technologist: 0x1F468, man_with_gua_pi_mao: 0x1F472, man_with_probing_cane: 0x1F468, man_with_turban: 0x1F473, man_with_veil: 0x1F470, mandarin: 0x1F34A, mango: 0x1F96D, mans_shoe: 0x1F45E, mantelpiece_clock: 0x1F570, manual_wheelchair: 0x1F9BD, maple_leaf: 0x1F341, maracas: 0x1FA87, marshall_islands: 0x1F1F2, martial_arts_uniform: 0x1F94B, martinique: 0x1F1F2, mask: 0x1F637, massage: 0x1F486, massage_man: 0x1F486, massage_woman: 0x1F486, mate: 0x1F9C9, mauritania: 0x1F1F2, mauritius: 0x1F1F2, mayotte: 0x1F1FE, meat_on_bone: 0x1F356, mechanic: 0x1F9D1, mechanical_arm: 0x1F9BE, mechanical_leg: 0x1F9BF, medal_military: 0x1F396, medal_sports: 0x1F3C5, medical_symbol: 0x2695, mega: 0x1F4E3, melon: 0x1F348, melting_face: 0x1FAE0, memo: 0x1F4DD, men_wrestling: 0x1F93C, mending_heart: 0x2764, menorah: 0x1F54E, mens: 0x1F6B9, mermaid: 0x1F9DC, merman: 0x1F9DC, merperson: 0x1F9DC, metal: 0x1F918, metro: 0x1F687, mexico: 0x1F1F2, microbe: 0x1F9A0, micronesia: 0x1F1EB, microphone: 0x1F3A4, microscope: 0x1F52C, middle_finger: 0x1F595, military_helmet: 0x1FA96, milk_glass: 0x1F95B, milky_way: 0x1F30C, minibus: 0x1F690, minidisc: 0x1F4BD, mirror: 0x1FA9E, mirror_ball: 0x1FAA9, mobile_phone_off: 0x1F4F4, moldova: 0x1F1F2, monaco: 0x1F1F2, money_mouth_face: 0x1F911, money_with_wings: 0x1F4B8, moneybag: 0x1F4B0, mongolia: 0x1F1F2, monkey: 0x1F412, monkey_face: 0x1F435, monocle_face: 0x1F9D0, monorail: 0x1F69D, montenegro: 0x1F1F2, montserrat: 0x1F1F2, moon: 0x1F314, moon_cake: 0x1F96E, moose: 0x1FACE, morocco: 0x1F1F2, mortar_board: 0x1F393, mosque: 0x1F54C, mosquito: 0x1F99F, motor_boat: 0x1F6E5, motor_scooter: 0x1F6F5, motorcycle: 0x1F3CD, motorized_wheelchair: 0x1F9BC, motorway: 0x1F6E3, mount_fuji: 0x1F5FB, mountain: 0x26F0, mountain_bicyclist: 0x1F6B5, mountain_biking_man: 0x1F6B5, mountain_biking_woman: 0x1F6B5, mountain_cableway: 0x1F6A0, mountain_railway: 0x1F69E, mountain_snow: 0x1F3D4, mouse: 0x1F42D, mouse2: 0x1F401, mouse_trap: 0x1FAA4, movie_camera: 0x1F3A5, moyai: 0x1F5FF, mozambique: 0x1F1F2, mrs_claus: 0x1F936, muscle: 0x1F4AA, mushroom: 0x1F344, musical_keyboard: 0x1F3B9, musical_note: 0x1F3B5, musical_score: 0x1F3BC, mute: 0x1F507, mx_claus: 0x1F9D1, myanmar: 0x1F1F2, nail_care: 0x1F485, name_badge: 0x1F4DB, namibia: 0x1F1F3, national_park: 0x1F3DE, nauru: 0x1F1F3, nauseated_face: 0x1F922, nazar_amulet: 0x1F9FF, necktie: 0x1F454, negative_squared_cross_mark: 0x274E, nepal: 0x1F1F3, nerd_face: 0x1F913, nest_with_eggs: 0x1FABA, nesting_dolls: 0x1FA86, netherlands: 0x1F1F3, neutral_face: 0x1F610, new: 0x1F195, new_caledonia: 0x1F1F3, new_moon: 0x1F311, new_moon_with_face: 0x1F31A, new_zealand: 0x1F1F3, newspaper: 0x1F4F0, newspaper_roll: 0x1F5DE, next_track_button: 0x23ED, ng: 0x1F196, ng_man: 0x1F645, ng_woman: 0x1F645, nicaragua: 0x1F1F3, niger: 0x1F1F3, nigeria: 0x1F1F3, night_with_stars: 0x1F303, nine: 0x0039, ninja: 0x1F977, niue: 0x1F1F3, no_bell: 0x1F515, no_bicycles: 0x1F6B3, no_entry: 0x26D4, no_entry_sign: 0x1F6AB, no_good: 0x1F645, no_good_man: 0x1F645, no_good_woman: 0x1F645, no_mobile_phones: 0x1F4F5, no_mouth: 0x1F636, no_pedestrians: 0x1F6B7, no_smoking: 0x1F6AD, non_potable_water: 0x1F6B1, norfolk_island: 0x1F1F3, north_korea: 0x1F1F0, northern_mariana_islands: 0x1F1F2, norway: 0x1F1F3, nose: 0x1F443, notebook: 0x1F4D3, notebook_with_decorative_cover: 0x1F4D4, notes: 0x1F3B6, nut_and_bolt: 0x1F529, o: 0x2B55, o2: 0x1F17E, ocean: 0x1F30A, octopus: 0x1F419, oden: 0x1F362, office: 0x1F3E2, office_worker: 0x1F9D1, oil_drum: 0x1F6E2, ok: 0x1F197, ok_hand: 0x1F44C, ok_man: 0x1F646, ok_person: 0x1F646, ok_woman: 0x1F646, old_key: 0x1F5DD, older_adult: 0x1F9D3, older_man: 0x1F474, older_woman: 0x1F475, olive: 0x1FAD2, om: 0x1F549, oman: 0x1F1F4, on: 0x1F51B, oncoming_automobile: 0x1F698, oncoming_bus: 0x1F68D, oncoming_police_car: 0x1F694, oncoming_taxi: 0x1F696, one: 0x0031, one_piece_swimsuit: 0x1FA71, onion: 0x1F9C5, open_book: 0x1F4D6, open_file_folder: 0x1F4C2, open_hands: 0x1F450, open_mouth: 0x1F62E, open_umbrella: 0x2602, ophiuchus: 0x26CE, orange: 0x1F34A, orange_book: 0x1F4D9, orange_circle: 0x1F7E0, orange_heart: 0x1F9E1, orange_square: 0x1F7E7, orangutan: 0x1F9A7, orthodox_cross: 0x2626, otter: 0x1F9A6, outbox_tray: 0x1F4E4, owl: 0x1F989, ox: 0x1F402, oyster: 0x1F9AA, package: 0x1F4E6, page_facing_up: 0x1F4C4, page_with_curl: 0x1F4C3, pager: 0x1F4DF, paintbrush: 0x1F58C, pakistan: 0x1F1F5, palau: 0x1F1F5, palestinian_territories: 0x1F1F5, palm_down_hand: 0x1FAF3, palm_tree: 0x1F334, palm_up_hand: 0x1FAF4, palms_up_together: 0x1F932, panama: 0x1F1F5, pancakes: 0x1F95E, panda_face: 0x1F43C, paperclip: 0x1F4CE, paperclips: 0x1F587, papua_new_guinea: 0x1F1F5, parachute: 0x1FA82, paraguay: 0x1F1F5, parasol_on_ground: 0x26F1, parking: 0x1F17F, parrot: 0x1F99C, part_alternation_mark: 0x303D, partly_sunny: 0x26C5, partying_face: 0x1F973, passenger_ship: 0x1F6F3, passport_control: 0x1F6C2, pause_button: 0x23F8, paw_prints: 0x1F43E, pea_pod: 0x1FADB, peace_symbol: 0x262E, peach: 0x1F351, peacock: 0x1F99A, peanuts: 0x1F95C, pear: 0x1F350, pen: 0x1F58A, pencil: 0x1F4DD, pencil2: 0x270F, penguin: 0x1F427, pensive: 0x1F614, people_holding_hands: 0x1F9D1, people_hugging: 0x1FAC2, performing_arts: 0x1F3AD, persevere: 0x1F623, person_bald: 0x1F9D1, person_curly_hair: 0x1F9D1, person_feeding_baby: 0x1F9D1, person_fencing: 0x1F93A, person_in_manual_wheelchair: 0x1F9D1, person_in_motorized_wheelchair: 0x1F9D1, person_in_tuxedo: 0x1F935, person_red_hair: 0x1F9D1, person_white_hair: 0x1F9D1, person_with_crown: 0x1FAC5, person_with_probing_cane: 0x1F9D1, person_with_turban: 0x1F473, person_with_veil: 0x1F470, peru: 0x1F1F5, petri_dish: 0x1F9EB, philippines: 0x1F1F5, phone: 0x260E, pick: 0x26CF, pickup_truck: 0x1F6FB, pie: 0x1F967, pig: 0x1F437, pig2: 0x1F416, pig_nose: 0x1F43D, pill: 0x1F48A, pilot: 0x1F9D1, pinata: 0x1FA85, pinched_fingers: 0x1F90C, pinching_hand: 0x1F90F, pineapple: 0x1F34D, ping_pong: 0x1F3D3, pink_heart: 0x1FA77, pirate_flag: 0x1F3F4, pisces: 0x2653, pitcairn_islands: 0x1F1F5, pizza: 0x1F355, placard: 0x1FAA7, place_of_worship: 0x1F6D0, plate_with_cutlery: 0x1F37D, play_or_pause_button: 0x23EF, playground_slide: 0x1F6DD, pleading_face: 0x1F97A, plunger: 0x1FAA0, point_down: 0x1F447, point_left: 0x1F448, point_right: 0x1F449, point_up: 0x261D, point_up_2: 0x1F446, poland: 0x1F1F5, polar_bear: 0x1F43B, police_car: 0x1F693, police_officer: 0x1F46E, policeman: 0x1F46E, policewoman: 0x1F46E, poodle: 0x1F429, poop: 0x1F4A9, popcorn: 0x1F37F, portugal: 0x1F1F5, post_office: 0x1F3E3, postal_horn: 0x1F4EF, postbox: 0x1F4EE, potable_water: 0x1F6B0, potato: 0x1F954, potted_plant: 0x1FAB4, pouch: 0x1F45D, poultry_leg: 0x1F357, pound: 0x1F4B7, pouring_liquid: 0x1FAD7, pout: 0x1F621, pouting_cat: 0x1F63E, pouting_face: 0x1F64E, pouting_man: 0x1F64E, pouting_woman: 0x1F64E, pray: 0x1F64F, prayer_beads: 0x1F4FF, pregnant_man: 0x1FAC3, pregnant_person: 0x1FAC4, pregnant_woman: 0x1F930, pretzel: 0x1F968, previous_track_button: 0x23EE, prince: 0x1F934, princess: 0x1F478, printer: 0x1F5A8, probing_cane: 0x1F9AF, puerto_rico: 0x1F1F5, punch: 0x1F44A, purple_circle: 0x1F7E3, purple_heart: 0x1F49C, purple_square: 0x1F7EA, purse: 0x1F45B, pushpin: 0x1F4CC, put_litter_in_its_place: 0x1F6AE, qatar: 0x1F1F6, question: 0x2753, rabbit: 0x1F430, rabbit2: 0x1F407, raccoon: 0x1F99D, racehorse: 0x1F40E, racing_car: 0x1F3CE, radio: 0x1F4FB, radio_button: 0x1F518, radioactive: 0x2622, rage: 0x1F621, railway_car: 0x1F683, railway_track: 0x1F6E4, rainbow: 0x1F308, rainbow_flag: 0x1F3F3, raised_back_of_hand: 0x1F91A, raised_eyebrow: 0x1F928, raised_hand: 0x270B, raised_hand_with_fingers_splayed: 0x1F590, raised_hands: 0x1F64C, raising_hand: 0x1F64B, raising_hand_man: 0x1F64B, raising_hand_woman: 0x1F64B, ram: 0x1F40F, ramen: 0x1F35C, rat: 0x1F400, razor: 0x1FA92, receipt: 0x1F9FE, record_button: 0x23FA, recycle: 0x267B, red_car: 0x1F697, red_circle: 0x1F534, red_envelope: 0x1F9E7, red_haired_man: 0x1F468, red_haired_woman: 0x1F469, red_square: 0x1F7E5, registered: 0x00AE, relaxed: 0x263A, relieved: 0x1F60C, reminder_ribbon: 0x1F397, repeat: 0x1F501, repeat_one: 0x1F502, rescue_worker_helmet: 0x26D1, restroom: 0x1F6BB, reunion: 0x1F1F7, revolving_hearts: 0x1F49E, rewind: 0x23EA, rhinoceros: 0x1F98F, ribbon: 0x1F380, rice: 0x1F35A, rice_ball: 0x1F359, rice_cracker: 0x1F358, rice_scene: 0x1F391, right_anger_bubble: 0x1F5EF, rightwards_hand: 0x1FAF1, rightwards_pushing_hand: 0x1FAF8, ring: 0x1F48D, ring_buoy: 0x1F6DF, ringed_planet: 0x1FA90, robot: 0x1F916, rock: 0x1FAA8, rocket: 0x1F680, rofl: 0x1F923, roll_eyes: 0x1F644, roll_of_paper: 0x1F9FB, roller_coaster: 0x1F3A2, roller_skate: 0x1F6FC, romania: 0x1F1F7, rooster: 0x1F413, rose: 0x1F339, rosette: 0x1F3F5, rotating_light: 0x1F6A8, round_pushpin: 0x1F4CD, rowboat: 0x1F6A3, rowing_man: 0x1F6A3, rowing_woman: 0x1F6A3, ru: 0x1F1F7, rugby_football: 0x1F3C9, runner: 0x1F3C3, running: 0x1F3C3, running_man: 0x1F3C3, running_shirt_with_sash: 0x1F3BD, running_woman: 0x1F3C3, rwanda: 0x1F1F7, sa: 0x1F202, safety_pin: 0x1F9F7, safety_vest: 0x1F9BA, sagittarius: 0x2650, sailboat: 0x26F5, sake: 0x1F376, salt: 0x1F9C2, saluting_face: 0x1FAE1, samoa: 0x1F1FC, san_marino: 0x1F1F8, sandal: 0x1F461, sandwich: 0x1F96A, santa: 0x1F385, sao_tome_principe: 0x1F1F8, sari: 0x1F97B, sassy_man: 0x1F481, sassy_woman: 0x1F481, satellite: 0x1F4E1, satisfied: 0x1F606, saudi_arabia: 0x1F1F8, sauna_man: 0x1F9D6, sauna_person: 0x1F9D6, sauna_woman: 0x1F9D6, sauropod: 0x1F995, saxophone: 0x1F3B7, scarf: 0x1F9E3, school: 0x1F3EB, school_satchel: 0x1F392, scientist: 0x1F9D1, scissors: 0x2702, scorpion: 0x1F982, scorpius: 0x264F, scotland: 0x1F3F4, scream: 0x1F631, scream_cat: 0x1F640, screwdriver: 0x1FA9B, scroll: 0x1F4DC, seal: 0x1F9AD, seat: 0x1F4BA, secret: 0x3299, see_no_evil: 0x1F648, seedling: 0x1F331, selfie: 0x1F933, senegal: 0x1F1F8, serbia: 0x1F1F7, service_dog: 0x1F415, seven: 0x0037, sewing_needle: 0x1FAA1, seychelles: 0x1F1F8, shaking_face: 0x1FAE8, shallow_pan_of_food: 0x1F958, shamrock: 0x2618, shark: 0x1F988, shaved_ice: 0x1F367, sheep: 0x1F411, shell: 0x1F41A, shield: 0x1F6E1, shinto_shrine: 0x26E9, ship: 0x1F6A2, shirt: 0x1F455, shit: 0x1F4A9, shoe: 0x1F45E, shopping: 0x1F6CD, shopping_cart: 0x1F6D2, shorts: 0x1FA73, shower: 0x1F6BF, shrimp: 0x1F990, shrug: 0x1F937, shushing_face: 0x1F92B, sierra_leone: 0x1F1F8, signal_strength: 0x1F4F6, singapore: 0x1F1F8, singer: 0x1F9D1, sint_maarten: 0x1F1F8, six: 0x0036, six_pointed_star: 0x1F52F, skateboard: 0x1F6F9, ski: 0x1F3BF, skier: 0x26F7, skull: 0x1F480, skull_and_crossbones: 0x2620, skunk: 0x1F9A8, sled: 0x1F6F7, sleeping: 0x1F634, sleeping_bed: 0x1F6CC, sleepy: 0x1F62A, slightly_frowning_face: 0x1F641, slightly_smiling_face: 0x1F642, slot_machine: 0x1F3B0, sloth: 0x1F9A5, slovakia: 0x1F1F8, slovenia: 0x1F1F8, small_airplane: 0x1F6E9, small_blue_diamond: 0x1F539, small_orange_diamond: 0x1F538, small_red_triangle: 0x1F53A, small_red_triangle_down: 0x1F53B, smile: 0x1F604, smile_cat: 0x1F638, smiley: 0x1F603, smiley_cat: 0x1F63A, smiling_face_with_tear: 0x1F972, smiling_face_with_three_hearts: 0x1F970, smiling_imp: 0x1F608, smirk: 0x1F60F, smirk_cat: 0x1F63C, smoking: 0x1F6AC, snail: 0x1F40C, snake: 0x1F40D, sneezing_face: 0x1F927, snowboarder: 0x1F3C2, snowflake: 0x2744, snowman: 0x26C4, snowman_with_snow: 0x2603, soap: 0x1F9FC, sob: 0x1F62D, soccer: 0x26BD, socks: 0x1F9E6, softball: 0x1F94E, solomon_islands: 0x1F1F8, somalia: 0x1F1F8, soon: 0x1F51C, sos: 0x1F198, sound: 0x1F509, south_africa: 0x1F1FF, south_georgia_south_sandwich_islands: 0x1F1EC, south_sudan: 0x1F1F8, space_invader: 0x1F47E, spades: 0x2660, spaghetti: 0x1F35D, sparkle: 0x2747, sparkler: 0x1F387, sparkles: 0x2728, sparkling_heart: 0x1F496, speak_no_evil: 0x1F64A, speaker: 0x1F508, speaking_head: 0x1F5E3, speech_balloon: 0x1F4AC, speedboat: 0x1F6A4, spider: 0x1F577, spider_web: 0x1F578, spiral_calendar: 0x1F5D3, spiral_notepad: 0x1F5D2, sponge: 0x1F9FD, spoon: 0x1F944, squid: 0x1F991, sri_lanka: 0x1F1F1, st_barthelemy: 0x1F1E7, st_helena: 0x1F1F8, st_kitts_nevis: 0x1F1F0, st_lucia: 0x1F1F1, st_martin: 0x1F1F2, st_pierre_miquelon: 0x1F1F5, st_vincent_grenadines: 0x1F1FB, stadium: 0x1F3DF, standing_man: 0x1F9CD, standing_person: 0x1F9CD, standing_woman: 0x1F9CD, star: 0x2B50, star2: 0x1F31F, star_and_crescent: 0x262A, star_of_david: 0x2721, star_struck: 0x1F929, stars: 0x1F320, station: 0x1F689, statue_of_liberty: 0x1F5FD, steam_locomotive: 0x1F682, stethoscope: 0x1FA7A, stew: 0x1F372, stop_button: 0x23F9, stop_sign: 0x1F6D1, stopwatch: 0x23F1, straight_ruler: 0x1F4CF, strawberry: 0x1F353, stuck_out_tongue: 0x1F61B, stuck_out_tongue_closed_eyes: 0x1F61D, stuck_out_tongue_winking_eye: 0x1F61C, student: 0x1F9D1, studio_microphone: 0x1F399, stuffed_flatbread: 0x1F959, sudan: 0x1F1F8, sun_behind_large_cloud: 0x1F325, sun_behind_rain_cloud: 0x1F326, sun_behind_small_cloud: 0x1F324, sun_with_face: 0x1F31E, sunflower: 0x1F33B, sunglasses: 0x1F60E, sunny: 0x2600, sunrise: 0x1F305, sunrise_over_mountains: 0x1F304, superhero: 0x1F9B8, superhero_man: 0x1F9B8, superhero_woman: 0x1F9B8, supervillain: 0x1F9B9, supervillain_man: 0x1F9B9, supervillain_woman: 0x1F9B9, surfer: 0x1F3C4, surfing_man: 0x1F3C4, surfing_woman: 0x1F3C4, suriname: 0x1F1F8, sushi: 0x1F363, suspension_railway: 0x1F69F, svalbard_jan_mayen: 0x1F1F8, swan: 0x1F9A2, swaziland: 0x1F1F8, sweat: 0x1F613, sweat_drops: 0x1F4A6, sweat_smile: 0x1F605, sweden: 0x1F1F8, sweet_potato: 0x1F360, swim_brief: 0x1FA72, swimmer: 0x1F3CA, swimming_man: 0x1F3CA, swimming_woman: 0x1F3CA, switzerland: 0x1F1E8, symbols: 0x1F523, synagogue: 0x1F54D, syria: 0x1F1F8, syringe: 0x1F489, t_rex: 0x1F996, taco: 0x1F32E, tada: 0x1F389, taiwan: 0x1F1F9, tajikistan: 0x1F1F9, takeout_box: 0x1F961, tamale: 0x1FAD4, tanabata_tree: 0x1F38B, tangerine: 0x1F34A, tanzania: 0x1F1F9, taurus: 0x2649, taxi: 0x1F695, tea: 0x1F375, teacher: 0x1F9D1, teapot: 0x1FAD6, technologist: 0x1F9D1, teddy_bear: 0x1F9F8, telephone: 0x260E, telephone_receiver: 0x1F4DE, telescope: 0x1F52D, tennis: 0x1F3BE, tent: 0x26FA, test_tube: 0x1F9EA, thailand: 0x1F1F9, thermometer: 0x1F321, thinking: 0x1F914, thong_sandal: 0x1FA74, thought_balloon: 0x1F4AD, thread: 0x1F9F5, three: 0x0033, thumbsdown: 0x1F44E, thumbsup: 0x1F44D, ticket: 0x1F3AB, tickets: 0x1F39F, tiger: 0x1F42F, tiger2: 0x1F405, timer_clock: 0x23F2, timor_leste: 0x1F1F9, tipping_hand_man: 0x1F481, tipping_hand_person: 0x1F481, tipping_hand_woman: 0x1F481, tired_face: 0x1F62B, tm: 0x2122, togo: 0x1F1F9, toilet: 0x1F6BD, tokelau: 0x1F1F9, tokyo_tower: 0x1F5FC, tomato: 0x1F345, tonga: 0x1F1F9, tongue: 0x1F445, toolbox: 0x1F9F0, tooth: 0x1F9B7, toothbrush: 0x1FAA5, top: 0x1F51D, tophat: 0x1F3A9, tornado: 0x1F32A, tr: 0x1F1F9, trackball: 0x1F5B2, tractor: 0x1F69C, traffic_light: 0x1F6A5, train: 0x1F68B, train2: 0x1F686, tram: 0x1F68A, transgender_flag: 0x1F3F3, transgender_symbol: 0x26A7, triangular_flag_on_post: 0x1F6A9, triangular_ruler: 0x1F4D0, trident: 0x1F531, trinidad_tobago: 0x1F1F9, tristan_da_cunha: 0x1F1F9, triumph: 0x1F624, troll: 0x1F9CC, trolleybus: 0x1F68E, trophy: 0x1F3C6, tropical_drink: 0x1F379, tropical_fish: 0x1F420, truck: 0x1F69A, trumpet: 0x1F3BA, tshirt: 0x1F455, tulip: 0x1F337, tumbler_glass: 0x1F943, tunisia: 0x1F1F9, turkey: 0x1F983, turkmenistan: 0x1F1F9, turks_caicos_islands: 0x1F1F9, turtle: 0x1F422, tuvalu: 0x1F1F9, tv: 0x1F4FA, twisted_rightwards_arrows: 0x1F500, two: 0x0032, two_hearts: 0x1F495, two_men_holding_hands: 0x1F46C, two_women_holding_hands: 0x1F46D, u5272: 0x1F239, u5408: 0x1F234, u55b6: 0x1F23A, u6307: 0x1F22F, u6708: 0x1F237, u6709: 0x1F236, u6e80: 0x1F235, u7121: 0x1F21A, u7533: 0x1F238, u7981: 0x1F232, u7a7a: 0x1F233, uganda: 0x1F1FA, uk: 0x1F1EC, ukraine: 0x1F1FA, umbrella: 0x2614, unamused: 0x1F612, underage: 0x1F51E, unicorn: 0x1F984, united_arab_emirates: 0x1F1E6, united_nations: 0x1F1FA, unlock: 0x1F513, up: 0x1F199, upside_down_face: 0x1F643, uruguay: 0x1F1FA, us: 0x1F1FA, us_outlying_islands: 0x1F1FA, us_virgin_islands: 0x1F1FB, uzbekistan: 0x1F1FA, v: 0x270C, vampire: 0x1F9DB, vampire_man: 0x1F9DB, vampire_woman: 0x1F9DB, vanuatu: 0x1F1FB, vatican_city: 0x1F1FB, venezuela: 0x1F1FB, vertical_traffic_light: 0x1F6A6, vhs: 0x1F4FC, vibration_mode: 0x1F4F3, video_camera: 0x1F4F9, video_game: 0x1F3AE, vietnam: 0x1F1FB, violin: 0x1F3BB, virgo: 0x264D, volcano: 0x1F30B, volleyball: 0x1F3D0, vomiting_face: 0x1F92E, vs: 0x1F19A, vulcan_salute: 0x1F596, waffle: 0x1F9C7, wales: 0x1F3F4, walking: 0x1F6B6, walking_man: 0x1F6B6, walking_woman: 0x1F6B6, wallis_futuna: 0x1F1FC, waning_crescent_moon: 0x1F318, waning_gibbous_moon: 0x1F316, warning: 0x26A0, wastebasket: 0x1F5D1, watch: 0x231A, water_buffalo: 0x1F403, water_polo: 0x1F93D, watermelon: 0x1F349, wave: 0x1F44B, wavy_dash: 0x3030, waxing_crescent_moon: 0x1F312, waxing_gibbous_moon: 0x1F314, wc: 0x1F6BE, weary: 0x1F629, wedding: 0x1F492, weight_lifting: 0x1F3CB, weight_lifting_man: 0x1F3CB, weight_lifting_woman: 0x1F3CB, western_sahara: 0x1F1EA, whale: 0x1F433, whale2: 0x1F40B, wheel: 0x1F6DE, wheel_of_dharma: 0x2638, wheelchair: 0x267F, white_check_mark: 0x2705, white_circle: 0x26AA, white_flag: 0x1F3F3, white_flower: 0x1F4AE, white_haired_man: 0x1F468, white_haired_woman: 0x1F469, white_heart: 0x1F90D, white_large_square: 0x2B1C, white_medium_small_square: 0x25FD, white_medium_square: 0x25FB, white_small_square: 0x25AB, white_square_button: 0x1F533, wilted_flower: 0x1F940, wind_chime: 0x1F390, wind_face: 0x1F32C, window: 0x1FA9F, wine_glass: 0x1F377, wing: 0x1FABD, wink: 0x1F609, wireless: 0x1F6DC, wolf: 0x1F43A, woman: 0x1F469, woman_artist: 0x1F469, woman_astronaut: 0x1F469, woman_beard: 0x1F9D4, woman_cartwheeling: 0x1F938, woman_cook: 0x1F469, woman_dancing: 0x1F483, woman_facepalming: 0x1F926, woman_factory_worker: 0x1F469, woman_farmer: 0x1F469, woman_feeding_baby: 0x1F469, woman_firefighter: 0x1F469, woman_health_worker: 0x1F469, woman_in_manual_wheelchair: 0x1F469, woman_in_motorized_wheelchair: 0x1F469, woman_in_tuxedo: 0x1F935, woman_judge: 0x1F469, woman_juggling: 0x1F939, woman_mechanic: 0x1F469, woman_office_worker: 0x1F469, woman_pilot: 0x1F469, woman_playing_handball: 0x1F93E, woman_playing_water_polo: 0x1F93D, woman_scientist: 0x1F469, woman_shrugging: 0x1F937, woman_singer: 0x1F469, woman_student: 0x1F469, woman_teacher: 0x1F469, woman_technologist: 0x1F469, woman_with_headscarf: 0x1F9D5, woman_with_probing_cane: 0x1F469, woman_with_turban: 0x1F473, woman_with_veil: 0x1F470, womans_clothes: 0x1F45A, womans_hat: 0x1F452, women_wrestling: 0x1F93C, womens: 0x1F6BA, wood: 0x1FAB5, woozy_face: 0x1F974, world_map: 0x1F5FA, worm: 0x1FAB1, worried: 0x1F61F, wrench: 0x1F527, wrestling: 0x1F93C, writing_hand: 0x270D, x: 0x274C, x_ray: 0x1FA7B, yarn: 0x1F9F6, yawning_face: 0x1F971, yellow_circle: 0x1F7E1, yellow_heart: 0x1F49B, yellow_square: 0x1F7E8, yemen: 0x1F1FE, yen: 0x1F4B4, yin_yang: 0x262F, yo_yo: 0x1FA80, yum: 0x1F60B, zambia: 0x1F1FF, zany_face: 0x1F92A, zap: 0x26A1, zebra: 0x1F993, zero: 0x0030, zimbabwe: 0x1F1FF, zipper_mouth_face: 0x1F910, zombie: 0x1F9DF, zombie_man: 0x1F9DF, zombie_woman: 0x1F9DF, zzz: 0x1F4A4 };
            def["car"] = 0x1F697;
            def["cat"] = 0x1F431;
            def["up"] = 0x2B06;
            def["down"] = 0x2B07;
            def["left"] = 0x2B05;
            def["right"] = 0x27A1;
            list = get_global("def", "emoji", def);
        }
        let code = search_start(text, list);
        if (code) return String.fromCodePoint(code);
        else return "";
    }
}

export function list_emoji_page(all = "@all", search = "@search", random = "@random") {
    let text = get_emoji("car");
    let list = get_global("def", "emoji");
    text = "";
    for (let i in list) text += i + " " + String.fromCodePoint(list[i]) + "\n";
    set_str(text, all);
    let field = get_elem(search);
    if (field) {
        field.oninput = function () {
            let txt = "";
            for (let i in list) {
                if (i.includes(field.value.toLowerCase())) txt += i + " " + String.fromCodePoint(list[i]) + "\n";
            }
            set_str(txt, all);
        }
    }
    let button = get_elem(random);
    if (button) {
        button.onclick = function () {
            let key = rand_elem(Object.keys(list));
            set_str(key, search);
            if (field) field.oninput();
        }
    }
}

export function load_tf(net, act) {
    let model = tf.sequential();
    let size = net_size(net);
    for (let i = 0; i < size.length - 1; i++) {
        model.add(tf.layers.dense({ units: size[i + 1], inputShape: [size[i]], activation: str_to_act(act[i], true) }));
    }
    for (let i = 0; i < size.length - 1; i++) {
        tf.tidy(() => {
            let wb = tf.tensor2d(net[i], [size[i] + 1, size[i + 1]]);
            let w = wb.slice([0, 0], [size[i], size[i + 1]]);
            let b = wb.slice([size[i], 0], [1, size[i + 1]]).reshape([size[i + 1]]);
            model.layers[i].setWeights([w, b]);
        });
    }
    return model;
}

/**
 * Activate the network using TensorFlow.js
 * @param {number[]|number[][]} x The input vector or matrix 
 * @param {any} model The TensorFlow.js model 
 * @returns {number[][]} 
 */
export function activate_tf(x, model) {
    let y = tf.tidy(() => {
        let input = is_mat(x) ? tf.tensor2d(x, [x.length, x[0].length]) : tf.tensor2d(x, [1, x.length]);
        let output = model.predict(input);
        return output.arraySync();
    });
    return is_mat(x) ? y : y[0];
}

/**
 * Classify the input using the TensorFlow.js model
 * @param {number[]|number[][]} x The input vector or matrix 
 * @param {any} model The TensorFlow.js model 
 * @returns {number[]} 
 */
export function classify_tf(x, model) {
    let y = activate_tf(x, model);
    let cls = y.map(yi => yi.length == 1 ? (yi[0] >= 0.5 ? 1 : 0) : arg_max(yi));
    return is_mat(x) ? cls : cls[0];
}

/**
 * Get the size of each layer in the network    
 * @param {number[][][]} net The network weights
 * @returns {number[]}
 */
export function net_size(net) {
    let n = net.length;
    let size = [net[0].length - 1];
    for (let i = 1; i < n; i++) size.push(Math.min(net[i - 1][0].length, net[i].length - 1));
    size.push(net[n - 1][0].length);
    return size;
}

export function plot_network_page(field = "") {
    let add = field_join(field);
    let txt = get_str("@net" + add);
    let net = [];
    let size = [];
    if (txt) net = get_weights(txt);
    else {
        size = get_set_vec("@units" + add, [3, 2, 2, 3], true);
        net = rand_weights(size, true);
        set_str(weights_to_str_line(net, 8), "@net" + add);
    }
    size = net_size(net);
    set_str(vec_to_str_line(size), "@units" + add);
    if (vec_sum(size) < 100) {
        let obj = weights_to_nn(net, true);
        two_paint("@plot" + add, obj);
    }
    let act = pad_zero(str_to_str_vec(get_str("@activation" + add, "ReLU, ReLU, Softmax")), net.length, "ReLU", false, true);
    set_str(vec_to_str_line(act), "@activation" + add);
    let x = pad_zero(get_mat("@inn" + add, rep(0, 1, net[0].length - 1), true), net[0].length - 1);
    let y = x.map(xi => activate_nn(xi, net, act));
    let tf_model = load_tf(net, act);
    let tf_y = activate_tf(x, tf_model);
    set_str(mat_to_str_line(x, 4), "@inn" + add);
    set_str(mat_to_str_line(y, 4), "@out" + add);
    set_str(mat_to_str_line(tf_y, 4), "@tf_out" + add);
}

/**
 * Count the number of time a substring appears
 * @param {string} s The string
 * @param {string|string[]} sub The substring
 * @returns {number}
 */
export function count_substring(s = "", sub = "") {
    return split(s, sub).length - 1;
}

/**
 * Trim characters from a string
 * @param {string|string[]} s The string
 * @param {string|string[]} t The list of prefix or suffix
 * @returns {any} 
 */
export function trim(s = "", t = [" ", "\n"]) {
    if (is_vec(s)) return s.map(si => trim(si, t));
    else {
        let str = String(s).trim();
        if (str == "") return str;
        let starts = starts_with(str, t);
        while (starts.length) {
            str = str.substring(starts.length);
            starts = starts_with(str, t);
        }
        let ends = ends_with(str, t);
        while (ends.length) {
            str = str.substring(0, str.length - ends.length);
            ends = ends_with(str, t);
        }
        return str;
    }
}

/**
 * Find the next possible name + index = 0, 1, 2, ... that's not in the id list
 * @param {string[]} id The list of existing ids
 * @returns {String}
 */
export function next_id(id = [""]) {
    let n = id.length;
    let i = 0;
    while (i <= n + 1) {
        if (!id.includes(String(i))) return String(i);
        i++;
    }
    return "-1";
}

/**
 * Generate a string sequence from a to b step d with prefix and postfix
 * @param {number|string} a Start
 * @param {number|string} b End
 * @param {number} d Increment
 * @param {string} pre Prefix
 * @param {string} post Postfix
 * @returns {any}
 */
export function str_seq(a = 0, b = 1, d = 1, pre = "", post = "") {
    let sq = seq(a, b, d);
    return sq.map(si => pre + si + post);
}

/**
 * Generate a string sequence from a to b step d with prefix and postfix
 * @param {number} a1 Start
 * @param {number} b1 End
 * @param {number} d1 Increment
 * @param {number} a1 Start
 * @param {number} b1 End
 * @param {number} d1 Increment
 * @param {string} pre Prefix
 * @param {string} post Postfix
 * @returns {any}
 */
export function str_double_seq(a1 = 0, b1 = 1, d1 = 1, a2 = 0, b2 = 1, d2 = 1, pre = "", post = "", sep = "") {
    let sq = double_seq(a1, b1, d1, 0, a2, b2, d2, 0);
    return sq.map(si => si.map(sij => pre + sij[0] + sep + sij[1] + post));
}

/**
 * Find the list of indices or values that converge to global min
 * @param {number[]} y The list
 * @param {boolean} max Whether to maximize
 * @param {boolean} index Whether to output index
 * @returns {number[]} 
 */
export function local_search(y = [], max = true, index = true) {
    let i = max ? arg_max(y) : arg_min(y);
    let left = i;
    while (left > 0 && ((max && y[left - 1] <= y[left]) || (!max && y[left - 1] >= y[left]))) left--;
    let right = i;
    while (right < y.length && ((max && y[right + 1] <= y[right]) || (!max && y[right + 1] >= y[right]))) right++;
    if (right < y.length - 1 && y[right + 1] < y[right - 1]) right--;
    let is = seq(left, right, 1);
    return index ? is : is.map(j => y[j]);
}

export function intersect(a = [], b = []) {
    let c = [];
    for (let x of a) {
        if (contains(b, x) && !contains(c, x)) c.push(x);
    }
    return c;
}

export function union(a = [], b = []) {
    let c = [];
    for (let x of a) {
        if (!contains(c, x)) c.push(x);
    }
    for (let x of b) {
        if (!contains(c, x)) c.push(x);
    }
    return c;
}

/**
 * Check if a list contains an element
 * @param {any[]|string} list The list or string
 * @param {any} x An element or substring
 * @param {boolean} one If it contains one of them
 * @param {boolean} index Whether to return index
 * @returns {any}
 */
export function contains(list = "", x = 0, one = true, index = false) {
    if (is_vec(x)) {
        let check = false;
        for (let i = 0; i < x.length; i++) {
            check = list.includes(x[i]);
            if (one && check) return (index ? i : x[i]);
            if (!one && !check) return (index ? -1 : "");
        }
        return one ? (index ? -1 : "") : (index ? x.length - 1 : x[x.length - 1]);
    }
    return list.includes(x) ? (index ? 0 : x) : (index ? -1 : "");
}

/**
 * Find the string closest to search string
 * @param {string} x The search string
 * @param {string[]|string[][]} list The vocabulary list
 * @param {number|number[]} index The column indices of the vocabulary list
 * @param {boolean} floor Previous word in the list
 * @param {boolean} sorted Whether list is sorted
 * @returns {any}
 */
export function auto_complete_index(x = "", list = [], index = -1, sep = ",", floor = false, sorted = false) {
    if (sorted) {
        let a = 0;
        let b = list.length - 1;
        let m = floor ? Math.floor((a + b) / 2) : Math.ceil((a + b) / 2);
        while (a < b) {
            let mid = list[m];
            if (x == mid) return m;
            else if (x < mid) b = m;
            else a = m;
            m = floor ? Math.floor((a + b) / 2) : Math.ceil((a + b) / 2);
        }
        return m;
    }
    else {
        let distance = [];
        if (typeof index == "number" && index < 0) distance = list.map(li => str_dist_start(x, li));
        else if (typeof index == "number") distance = list.map(li => str_dist_start(x, get_i(li, index, x)));
        else {
            let xi = x.split(sep);
            distance = list.map(li => index.reduce((s, ind, i) => s + (xi[i] ? str_dist_start(xi[i], li[ind]) : 0), 0));
        }
        return arg_min(distance);
    }
}

/**
 * Save Cookie
 * @param {string} prefix The prefix
 * @param {string} name The name of the cookie
 * @param {string} value The value of the cookie
 * @param {string} list The list of cookies
 * @param {string} days The number of days to keep the cookie
 * @returns {any}
 */
export function save_cookie_page(prefix = "pre", name = "cookie", value = "", list = "", days = "365") {
    let pre = get_str(prefix);
    let file = get_str(name);
    set_cookie(pre + "_" + file, get_str(value), days);
    let current = get_cookie(pre);
    if (current) {
        let all = current.split(",,");
        all.push(file);
        all = [... new Set(all)];
        current = all.join(",,");
    }
    else current = file;
    set_cookie(pre, current, days);
    if (list) update_select(list, current, ",,");
}

export function load_cookie_page(prefix = "pre", name = "cookie", load = "", alt = "", copy = "") {
    let file = get_str(name);
    let cat = get_str(load);
    if (cat) set_str(cat, load);
    else {
        let pre = get_str(prefix);
        cat = get_cookie(pre + "_" + file);
        set_str(cat, load);
    }
    if (copy) set_str(file, copy);
}

export function load_cookie() {
    //console.log("LOAD");
}

export function prevent_bad_scroll(event, box) {
    let start = box.selectionStart;
    let end = box.selectionEnd;
    let text = box.value;
    if (event.key == "Enter" && start < text.length - 1) {
        event.preventDefault();
        box.value = text.substring(0, start) + "\n" + text.substring(end);
        box.selectionStart = start + 1;
        box.selectionEnd = start + 1;
    }
    else if (event.key == "Backspace") {
        event.preventDefault();
        let change = start == end ? 1 : 0;
        box.value = text.substring(0, Math.max(0, start - change)) + text.substring(end);
        box.selectionStart = start - change;
        box.selectionEnd = start - change;
    }
}

export function match_delimit_page(line = "", out = "", left = "([{", right = ")]}") {
    let cat = match_delimit(line, left, right);
    if (cat == 0) set_str("-", out);
    else if (cat > 0) set_str("Add " + ")".repeat(cat), out);
    else if (cat < 0) set_str("Remove " + ")".repeat(Math.abs(cat)), out);
}

export function match_delimit(line = "", left = "([{", right = ")]}") {
    let count = 0;
    for (let c of line) {
        if (left.includes(c) && count >= 0) count++;
        else if (right.includes(c)) count--;
    }
    return count;
}

export function get_selected(input = "input") {
    let box = get_elem(input);
    return box.value.substring(box.selectionStart, box.selectionEnd);
}

export function find_word(text, list) {
    if (!text || !list || !list.length) return -1;
    let n = list.length;
    let na = 0;
    let nb = n;
    let nm = Math.floor(n / 2);
    let iter = 0;
    let max_iter = Math.log(n) / Math.log(2) + 1;
    if (text < list[0].w) return 0;
    if (text > list[n - 1].w) return n;
    while (iter <= max_iter) {
        if (text <= list[nm].w && text > list[Math.max(nm - 1, 0)].w) return nm;
        else if (text < list[nm].w) nb = nm;
        else if (text > list[nm].w) na = nm;
        if (na == nb) return na;
        else nm = Math.floor((na + nb) / 2);
        iter++;
    }
    return -1;
}

export function insert_word(word, list) {
    if (word && word.w && word.w.trim()) {
        let nm = find_word(word.w, list);
        if (list[nm] && list[nm].w != word.w) {
            if (nm == 0) list.unshift(word);
            else list.splice(nm - 1, 0, word);
        }
        else if (list[nm]) list[nm].m++;
        else list.push(word);
    }
}

export function list_word(tx, list, max = 10) {
    let ls = [];
    let text = tx.trim();
    let n = list.length;
    let nt = text.length;
    if (text == "*")
        ls = list.slice();
    else if (nt > 0) {
        let nm = find_word(text, list);
        for (let i = nm; i < n; i++) {
            if (!list[i].w.startsWith(text)) break;
            if (list[i].w.length > nt) ls.push(list[i]);
        }
    }
    else ls = [];
    ls.sort((a, b) => (a.n + a.m == b.n + b.m ? (a.w > b.w ? 1 : -1) : (a.n + a.m < b.n + b.m ? 1 : -1)));
    return ls.slice(0, max).map(ai => ai.w + " " + (ai.d || ""));
}

export function last_word(text, index = text.length - 1, sep = " ,.;()[]{}\n\t") {
    let i = index;
    while (i >= 0 && !sep.includes(text.charAt(i))) i--;
    return text.substring(i + 1, index + 1);
}

export function last_line(text, index = text.length - 1) {
    return last_word(text, index, "\n");
}

export function next_word(text, index = 0, sep = " ,.;()[]{}\n\t") {
    let i = index;
    while (i < text.length && !sep.includes(text.charAt(i))) i++;
    return text.substring(index, i);
}

export function next_line(text, index = 0) {
    return next_word(text, index, "\n");
}

export function tst_put(x, key = "", val = 1, d = 0) {
    let c = key.charAt(d);
    if (x == undefined) x = { c: c };
    if (c < x.c) x.left = tst_put(x.left, key, val, d);
    else if (c > x.c) x.right = tst_put(x.right, key, val, d);
    else if (d < key.length - 1) x.mid = tst_put(x.mid, key, val, d + 1);
    else x.val = val;
    return x;
}

export function tst_get(x, key = "", d = 0) {
    if (x == undefined) return -1;
    let c = key.charAt(d);
    if (c < x.c) return tst_get(x.left, key, d);
    else if (c > x.c) return tst_get(x.right, key, d);
    else if (d < key.length - 1) return tst_get(x.mid, key, d + 1);
    else return x.val;
}

/**
 * Find weighted distance between two strings
 * @param {string} start The search string
 * @param {string} str The list string
 * @param {number} factor Relative importance of first letter
 * @param {number} base Smallest character index, 31 default, 96 only lower letters
 * @returns {any}
 */
export function str_dist_start(start = "", str = "", factor = 100, base = 31) {
    let n = Math.min(start.length, str.length);
    let np = Math.max(start.length, str.length);
    let sum = 0;
    for (let i = 0; i < np; i++) {
        if (i < n) sum += Math.abs(Math.abs(start.charCodeAt(i) - base) - Math.abs(str.charCodeAt(i) - base)) * Math.pow(factor, - i);
        else if (i < start.length) sum += Math.abs(start.charCodeAt(i) - base) * Math.pow(factor, - i);
        else if (i < str.length) sum += Math.abs(str.charCodeAt(i) - base) * Math.pow(factor, - i);
    }
    return sum;
}

/**
 * Combine the comments 1 * comment + 0 * (comment)
 * @param {string[]} comments Display 1 + Positive or 0 + Negative
 * @param {number[]} ones List of 0 or 1
 * @param {string[]} adds List of additions
 * @param {string} sep Separator to join the strings
 * @param {string} start Negative comment begin
 * @param {string} end Negative comment end
 * @returns {any}
 */
export function vec_dot_comment(comments = [], ones = [], adds = [], sep = " ", start = "(", end = ")", open = "(", close = ")", fill = "??") {
    let com = "", c = "", cur = "";
    let add = 0;
    let list = [], split = [];
    for (let i = 0; i < comments.length; i++) {
        c = comments[i];
        cur = "";
        if (ones[i] > 0 && !starts_with(c, start)) cur = get_str(c, "");
        else if (ones[i] == 0 && starts_with(c, start)) cur = String(c).substring(start.length, c.length - end.length);
        if (cur.includes("||")) {
            list = cur.split("||");
            cur = list[rand_int(0, list.length - 1)];
        }
        if (ones[i] > 0 && adds.length && adds.length > add) {
            split = adds[add].split(fill);
            if (split.length > 1) cur = replace(cur, fill, split.slice(1).map(s => s.trim()));
            if (split[0].trim() != "") cur = cur.trim() + " " + open + split[0].trim() + close;
            add++;
        }
        else cur = cur.trim();
        com += ((cur == "" || com == "") ? "" : sep) + cur;
    }
    return com;
}

/**
 * Remove or keep lines containing the key
 * @param {string} input Input field name
 * @param {string} key Key or field name
 * @param {boolean} keep Whether to keep or remove lines with key
 * @returns {any}
 */
export function keep_lines(input = "", key = "", keep = true) {
    let list = input.split("\n");
    let output = "";
    if (keep) output = list.reduce((s, i) => i.indexOf(key) >= 0 ? s + i + "\n" : s, "");
    else output = list.reduce((s, i) => i.indexOf(key) < 0 ? s + i + "\n" : s, "");
    return output.substring(0, output.length - 1);
}

/**
 * Add or remove prefix to input
 * @param {string} input Input field name
 * @param {string} prefix Prefix or field name
 * @param {boolean} cut Whether to remove or add
 * @returns {any}
 */
export function add_to_start(input = "", prefix = "", cut = false) {
    let list = input.split("\n");
    let output = "";
    if (cut) output = list.reduce((s, i) => i.startsWith(prefix) ? s + i.substring(prefix.length) + "\n" : s + i + "\n", "");
    else output = list.reduce((s, i) => s + prefix + i + "\n", "");
    return output.substring(0, output.length - 1);
}

/**
 * Add or remove suffix to input
 * @param {string} input Input field name
 * @param {string} suffix Suffix or field name
 * @param {boolean} cut Whether to remove or add
 * @returns {any}
 */
export function add_to_end(input = "", suffix = "", cut = false) {
    let list = input.split("\n");
    let output = "";
    if (cut) output = list.reduce((s, i) => i.endsWith(suffix) ? s + i.substring(0, i.length - suffix.length) + "\n" : s + i + "\n", "");
    else output = list.reduce((s, i) => s + i + suffix + "\n", "");
    return output.substring(0, output.length - 1);
}
//#endregion

//#region Character Manipulation
/**
 * Count the number of occurrence of space, a, b, ..., zs
 * @param {string} script The script 
 * @returns {number[]}
 */
export function count_char(script = "", space_first = true) {
    let code = rep(0, 27);
    let c = 0;
    for (let i = 0; i < script.length; i++) {
        let c = char_code_to_char(script.charCodeAt(i), space_first);
        if (c >= 0) code[c]++;
    }
    return code;
}

export function count_char_trans(script = "", space_first = true) {
    let code = rep(0, 27, 27);
    let cur = 0;
    let prev = char_code_to_char(script.charCodeAt(0));
    for (let i = 1; i < script.length; i++) {
        cur = char_code_to_char(script.charCodeAt(i), space_first);
        if (cur >= 0 && prev >= 0) code[prev][cur]++;
        prev = cur;
    }
    return code;
}

export function char_code_to_char(code = 0, space_first = true) {
    if (code == 32) return (space_first ? 0 : 26);
    else if (code >= 97 && code <= 122) return code - (space_first ? 96 : 97);
    else return -1;
}

export function str_to_char(script = "", space_first = true) {
    let list = [];
    for (let i = 0; i < script.length; i++) list.push(char_code_to_char(script.charCodeAt(i), space_first));
    return list;
}
//#endregion

//#region String Conversion
/**
 * Convert "1,2:4,-2" to [1,2,3,4,len-2]
 * @param {string|string[]|number|number[]} s The string
 * @param {string|string[]|number|number[]} r The remove list
 * @param {number} n The length of the array
 * @returns {number[]}
 */
export function str_to_index(s = "", r = "", n = 0) {
    let list = (is_vec(s) ? s.join(",") : String(s)).split(",");
    let remove = (is_vec(r) ? r.join(",") : String(r));
    if (n <= 0) {
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].trim().startsWith("-")) remove += "," + (list.splice(i, 1)[0].trim().substring(1));
        }
    }
    let result = [];
    for (let part of list) {
        if (part.includes(":")) {
            if (part.trim().endsWith(":")) part += (n - 1);
            let i = part.split(":").map(Number);
            if (i[0] < 0) i[0] = n + i[0];
            if (i[1] < 0) i[1] = n + i[1];
            if (i[1] < i[0]) result.push(...seq(i[1], i[0], 1));
            else result.push(...seq(i[0], i[1], 1));
        }
        else result.push(Number(part));
    }
    if (remove != "") {
        let remove_list = str_to_index(remove, "", n);
        for (let i = result.length - 1; i >= 0; i--) {
            if (remove_list.includes(result[i])) result.splice(i, 1);
        }
    }
    return result;
}

/**
 * Check if an array is all integer
 * @param {number|number[]} x The array
 */
export function is_int(x = 0, pos = false, zero = 0) {
    if (is_vec(x)) return x.reduce((s, i) => s && is_int(i, pos), true);
    else return Number.isInteger(x) && (pos ? x >= zero : true);
}

export function str_to_bool(str = "f") {
    return !starts_with(str, ["f", "n", "0"], true);
}

/**
 * Round a number x to n decimal places
 * @param {number|string|number[]|string[]|number[][]|string[][]} x The number
 * @param {number} n Significant digits or rounding bin
 * @param {boolean} dig Whether n is digits
 * @returns {any}
 */
export function round(x = 0, n = 4, dig = true) {
    if (is_vec(x)) return x.map(i => round(i, n));
    else {
        let y = (typeof x == "string" ? Number(x) : x);
        if (n <= 0) return Math.round(y);
        else if (n < 1 || !dig) return Math.round(y / n) * n;
        else return Number(y.toFixed(n));
    }
}

export function sym_vec_to_str(x = "x", n = 2) {
    if (n <= 0) return "[]";
    let s = "[" + x + "[1]";
    for (let i = 1; i < n; i++) s += ", " + x + "[" + (i + 1) + "]";
    return s + "]";
}

/**
 * List of common delimiters
 * @param {string|string[]} exclude Delimiters to exclude
 * @returns 
 */
export function get_div_list(exclude = "") {
    let list = ["\n", "\t", ";", ",", " "];
    if (is_vec(exclude)) return list.filter(s => !exclude.includes(s));
    else if (exclude) return list.filter(s => exclude != s);
    else return list;
}

/**
 * Convert to string expression w0 x0 + w1 x1 + ...
 * @param {any[]} w The coefficients
 * @param {string[]} xn The variable names
 * @returns {any}
 */
export function lin_eq_to_str(w = [0], xn = []) {
    let str = "";
    let n = w.length;
    let nx = xn.length;
    let x = xn;
    if (nx == 0) x = str_seq(0, n - 1, 1, "x");
    else if (nx == 1 && n > 2) x = str_seq(0, n - 1, 1, xn[0]);
    else if (nx != n) x = reshape(xn, 1, n, "")[0];
    for (let i = 0; i < n; i++) {
        if (str != "" && w[i] > 0) str += " + ";
        if (w[i] == 1 && x[i] != "") str += x[i];
        else if (w[i] == -1 && x[i] != "") str += (str == "" ? "-" : " - ") + x[i];
        else if (w[i] < 0) str += (str == "" ? "-" : " - ") + Math.abs(w[i]) + x[i];
        else if (w[i] != 0) str += w[i] + " " + x[i];
    }
    return (str == "" ? "0" : str);
}

/**
 * Convert A x <= b to list of a00 x0 + a01 x1 + ...
 * @param {number[][]} w Coefficients
 * @param {number[]} b Constants
 * @param {string[]} x Names
 * @param {string} less "<="
 * @param {boolean} combine Whether to combine a x <= b with -a x >= -b 
 */
export function lin_sys_to_str(w = [[]], b = [], x = [], less = "=", combine = false) {
    let n = Math.min(w.length, b.length);
    let p0 = "";
    let skip = false;
    for (let i = 0; i < n; i++) {
        if (skip) skip = false;
        else {
            p0 += lin_eq_to_str(w[i], x);
            if (combine && i < n - 1 && equal(w[i], vec_mul(w[i + 1], -1)) && b[i] == -b[i + 1]) {
                p0 += " = " + b[i] + "\n";
                skip = true;
            }
            else p0 += " " + less + " " + b[i] + "\n";
        }
    }
    return p0;
}

/**
 * Convert min c x st A x <= b to list of a00 x0 + a01 x1 + ...
 * @param {number[][]} a Coefficients
 * @param {number[]} b Constants
 * @param {number[]} c Objective
 * @param {string[]} x Names
 * @param {string} less "<="
 * @param {boolean} min Whether to minimize or maximize
 * @param {number[][]} ae Constants 2
 * @param {number[]} be Objective 2
 * @param {string} le "<="
 */
export function lin_prog_to_str(a = [[]], b = [], c = [], x = [], less = "<=", min = true, ae = [[0]], be = [0], le = "=") {
    let p0 = (min ? "min" : "max") + " " + lin_eq_to_str(c, x) + "\n";
    p0 += lin_sys_to_str(a, b, x, less, true);
    if (ae && be) p0 += lin_sys_to_str(ae, be, x, le, false);
    return p0;
}

/**
 * Print {key : item, key : item, ...}
 * @param {any[]} key The key
 * @param {any[][]|any[]} item The items 
 * @param {number} n The significance, decimal places
 * @param {string} ic Inner :
 * @param {string} os Outer ,
 * @param {string} is Inner , for item
 * @param {string} ol Outer left {
 * @param {string} or Outer right }
 * @param {string} il Inner left [, for item
 * @param {string} ir Inner right ], for item
 * @returns {string}
 */
export function dict_to_str(key = [0], item = [0], n = -1, ic = ": ", os = ", ", is = ", ", ol = "{", or = "}", il = "[", ir = "]") {
    if (key.length != item.length) return dict_to_str(seq(0, item.length - 1, 1), item, n, ic, os, is, ol, or, il, ir);
    let str_dict = key.map((ki, i) => String(ki) + ic + (is_vec(item[i]) ? vec_to_str(item[i], n, is, il, ir) : (typeof item[i] == "number" && n >= 0) ? item[i].toFixed(n) : String(item[i])));
    return ol + str_dict.join(os) + or;
}

/**
 * Print {key : item, key : item, ...}
 * @param {any[]} key The key
 * @param {any[][]|any[]} item The items 
 * @param {number} n The significance, decimal places
 * @param {string} colon Inner :
 * @param {string} comma Inner ,
 * @returns {string}
 */
export function dict_to_str_line(key = [0], item = [0], n = -1, colon = ": ", comma = ", ") {
    return dict_to_str(key, item, n, colon, "\n", comma, "", "", "", "");
}

/**
 * Convert a vector to [x, y, z, w]
 * @param {any[]} vec The vector
 * @param {number} n The significance, decimal places
 * @param {string} is Inner ,
 * @param {string} il Inner left [
 * @param {string} ir Inner right ]
 * @returns {string}
 */
export function vec_to_str(vec = [0], n = -1, is = ", ", il = "[", ir = "]") {
    let str_vec = vec.map(i => (typeof i == "number" && n >= 0) ? i.toFixed(n) : String(i));
    return il + str_vec.join(is) + ir;
}

/**
 * Convert a vector to x, y, z, w
 * @param {any[]} vec The vector
 * @param {number} n The significance, decimal places
 * @param {string} comma Inner ,
 * @returns {string}
 */
export function vec_to_str_line(vec = [0], n = -1, comma = ", ") {
    return vec_to_str(vec, n, comma, "", "");
}

/**
 * Convert a vector to x, y, z, w
 * @param {any[]} vec The vector
 * @param {number} n The significance, decimal places
 * @param {string} lan Language: MATLAB
 * @returns {string}
 */
export function vec_to_str_lan(vec = [0], n = -1, lan = "MATLAB", quotes = false) {
    if (!quotes && vec.length && typeof vec[0] == "string") return vec_to_str_lan(vec.map(i => "\"" + i + "\""), n, lan, true);
    if (lan == "MATLAB") return vec_to_str(vec, n, " ", "[", "]");
    else if (lan == "JS" || lan == "JavaScript" || lan == "Java") return vec_to_str(vec, n, ", ", "[", "]");
    else return vec_to_str_line(vec, n);
}

/**
 * Convert a vector to x, y, z, w
 * @param {any[]} vec The vector
 * @param {number} n The significance, decimal places
 * @param {string} comma Inner ,
 * @returns {string}
 */
export function vec_to_str_list(vec = [0], n = -1, comma = "; ") {
    return vec_to_str(vec, n, comma, "", "");
}

/**
 * Convert a matrix to [[1, 2, ..., n], [2, 3, ..., n], [..., ..., ..., ...], [n, n + 1, ..., n + n]]
 * @param {any|any[]|any[][]} mat The matrix 
 * @param {number} first First few to keep
 * @param {number} mid Middle numbers
 * @param {number} last Last few to keep
 * @param {string} dot replace missing entries by ...
 */
export function mat_to_short_str(mat = [[0]], first = 2, mid = 0, last = 1, dots = 1, dot = "\"\"") {
    if (is_mat(mat)) {
        let n = first + mid + last + (mid == 0 ? 1 : 2) * dots;
        let nr = n_row(mat);
        let nc = n_col(mat, true);
        let n1 = Math.min(n, nr);
        let n2 = Math.min(n, nc);
        let m = rep(dot, n1, n2);
        let ip = 0;
        let jp = 0;
        for (let i = 0; i < n1; i++) {
            for (let j = 0; j < n2; j++) {
                ip = get_short_i(i, nr, first, mid, last, dots);
                jp = get_short_i(j, nc, first, mid, last, dots);
                if (ip >= 0 && jp >= 0) m[i][j] = mat[ip][jp];
            }
        }
        return mat_to_str(m);
    }
    else if (is_vec(mat)) return mat_to_short_str([mat], first, mid, last, dots, dot);
    else return String(mat);
}

/**
 * Add spaces to string to fix length
 * @param {string} text Original text
 * @param {number} len Length
 * @param {boolean} cut Whether for cut shorten string 
 * @returns {string}
 */
export function pad_str(text = "", len = 0, cut = true, front = false, space = " ") {
    let s = String(text);
    if (s.length > len) return cut ? s.substring(0, len) : s;
    else if (front) return space.repeat(len - s.length) + s;
    return s + space.repeat(len - s.length);
}

/**
 * Align the string with added space
 * @param {any[][]} mat Matrix
 * @param {string} sep Column separator 
 * @returns {string}
 */
export function mat_to_aligned_str(mat = [[]], sep = ";") {
    let str = mat.map(mi => mi.map(String));
    let sizes = mat_max_by_col(str.map(mi => mi.map(mij => mij.length)));
    str = str.map(si => si.map((sij, j) => pad_str(sij, sizes[j])));
    return mat_to_str(str, -1, "\n", sep);
}

/**
 * Get position i
 * @param {number} i Index
 * @param {number} len Length
 * @param {number} first First
 * @param {number} mid Mid
 * @param {number} last Last
 * @param {number} dots Dots
 * @returns {number}
 */
export function get_short_i(i = 0, len = 1, first = 2, mid = 0, last = 1, dots = 1) {
    if (i < first || (first + mid + last > len)) return i;
    let ip = i - first - dots;
    if (mid != 0 && ip >= 0 && ip < mid) return ip + Math.floor((len - mid) * 0.5);
    ip = ip - mid - (mid == 0 ? 0 : 1) * dots;
    if (ip >= 0) return ip + len - last;
    return -1;
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} os Outer ,
 * @param {string} is Inner ,
 * @param {string} ol Outer left {
 * @param {string} or Outer right }
 * @param {string} il Inner left [
 * @param {string} ir Inner right ]
 * @returns {string}
 */
export function mat_to_str(mat = [[0]], n = -1, os = ", ", is = ", ", ol = "[", or = "]", il = "[", ir = "]") {
    let str_vec = mat.map(i => vec_to_str(i, n, is, il, ir));
    return ol + str_vec.join(os) + or;
}

/**
 * Convert a matrix to x, y /n z, w
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} comma Inner ,
 * @returns {string}
 */
export function mat_to_str_line(mat = [[0]], n = -1, comma = ", ") {
    return mat_to_str(mat, n, "\n", comma, "", "", "", "");
}

/**
 * Convert a matrix to input of a specific format
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} lan Languages: MATLAB
 * @returns {string}
 */
export function mat_to_str_lan(mat = [[0]], n = -1, lan = "MATLAB") {
    if (lan == "MATLAB") return mat_to_str(mat, n, "; ", " ", "[", "]", "", "");
    else if (lan == "JS" || lan == "JavaScript" || lan == "Java") return mat_to_str(mat, n, ", ", ", ", "[", "]", "[", "]");
    else return mat_to_str_line(mat, n);
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string|string[]} sep Separator ,
 * @param {string|string[]} lb Left bracket [
 * @param {string|string[]} rb Right bracket ]
 * @param {number} level 0
 * @returns {string}
 */
export function array_to_str(mat = [[0]], n = -1, sep = ", ", lb = "[", rb = "]", level = 0) {
    if (is_vec(mat)) return get_i(lb, level, "[", true) + mat.map(i => array_to_str(i, n, sep, lb, rb, level + 1)).join(get_i(sep, level, ", ", true)) + get_i(rb, level, "]", true);
    else return (typeof mat == "number" && n >= 0) ? mat.toFixed(n) : String(mat);
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} os Outer ,
 * @param {string} is Inner ,
 * @param {string} es Innermost ,
 * @param {string} ol Outer left {
 * @param {string} or Outer right }
 * @param {string} il Inner left [
 * @param {string} ir Inner right ]
 * @param {string} el Innermost left <
 * @param {string} er Innermost right >
 * @returns {string}
 */
export function weights_to_str(mat = [[[0, 0]]], n = -1, os = "\n-----\n", is = "\n", es = ", ", ol = "", or = "", il = "", ir = "", el = "", er = "") {
    return array_to_str(mat, n, [os, is, es], [ol, il, el], [or, ir, er]);
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} sep Separator between matrices -----
 * @returns {string}
 */
export function weights_to_str_line(mat = [[[0, 0]]], n = -1, sep = "-----") {
    return weights_to_str(mat, n, "\n" + sep + "\n");
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} os Outer ,
 * @param {string} is Inner ,
 * @param {string} es Innermost ,
 * @param {string} ol Outer left {
 * @param {string} or Outer right }
 * @param {string} il Inner left [
 * @param {string} ir Inner right ]
 * @param {string} el Innermost left <
 * @param {string} er Innermost right >
 * @returns {string}
 */
export function game_to_str(mat = [[[0, 0]]], n = -1, os = ", ", is = ", ", es = ", ", ol = "[", or = "]", il = "[", ir = "]", el = "[", er = "]") {
    return array_to_str(mat, n, [os, is, es], [ol, il, el], [or, ir, er]);
}

/**
 * Convert a matrix to [[x, y], [z, w]]
 * @param {any[][]} mat The matrix
 * @param {number} n The significance, decimal places 
 * @param {string} player Innermost ,
 * @param {string} action Inner ,
 * @param {string} lg Innermost [
 * @param {string} rg Innermost ]
 * @returns {string}
 */
export function game_to_str_line(mat = [[[0, 0]]], n = -1, player = ", ", action = "; ", lg = "(", rg = ")") {
    return game_to_str(mat, n, "\n", action, player, "", "", "", "", lg, rg);
}

/**
 * Get the number of decimal places for a string or a number
 * @param {string} x The string version of the number
 * @returns {number}
 */
export function get_decimal(x = "") {
    if (typeof x == "string") {
        let n = x.indexOf(".");
        if (n < 0) return 0;
        else return x.length - n - 1;
    }
    else if (typeof x == "number") return get_decimal(String(x));
    else return -1;
}

/**
 * Search a table by ID
 * @param {string} key The key
 * @param {any[]|any[][]} table The table
 * @param {number} col Which column
 * @param {string} before remove the rest of the string
 * @param {string} split split the key
 * @returns {number}
 */
export function search_by_id(key = "", table = [[]], col = 0, before = "", split = "") {
    let ent = "";
    let at = -1;
    if (split) {
        let keys = key.split(split);
        if (keys.length > 1) {
            return Math.max(...keys.map(ki => search_by_id(ki, table, col, before)));
        }
    }
    let kee = substring_between(key.trim().toLowerCase(), "", "@");
    for (let i = 0; i < table.length; i++) {
        if (col < 0) ent = String(table[i]).trim().toLowerCase();
        else if (table[i].length > col) ent = table[i][col].trim().toLowerCase();
        at = before == "" ? -1 : ent.indexOf(before);
        if (at >= 0) ent = ent.substring(0, at);
        if (kee == ent) return i;
    }
    return -1;
}

/**
 * Convert fraction to string
 * @param {number|number[]} num List of numerators
 * @param {number} sum Denominator
 * @returns {string}
 */
export function frac_to_str(num = [0], sum = 0) {
    if (is_vec(num)) {
        let total = (sum == 0 ? vec_sum(num) : sum);
        return "[" + num.reduce((s, n, i) => s + (i > 0 ? "," : "") + frac_to_str(n, total), "") + "]";
    }
    else {
        let frac = factor_frac(num, sum);
        return (frac[0] < 0 ? "- " : "") + Math.abs(frac[0]) + "/" + frac[1];
    }
}

/**
 * Convert square root to string
 * @param {number|number[]} num List of numbers
 * @returns {string}
 */
export function sqrt_to_str(num = [0]) {
    if (is_vec(num)) return "[" + num.reduce((s, n, i) => s + (i > 0 ? "," : "") + sqrt_to_str(n), "") + "]";
    else {
        let cur = factor_sqrt(num);
        return (cur[0] != 1 ? cur[0] + " " : "") + (cur[1] != 1 ? "sqrt(" + cur[1] + ")" : "");
    }
}

/**
 * Convert fraction over square root to string
 * @param {number|number[]} num List of numerators
 * @param {number} sum Denominator
 * @returns {string}
 */
export function frac_sqrt_to_str(num = [0], sum = 0) {
    if (is_vec(num)) {
        let total = (sum == 0 ? norm_sq(num, 2) : sum);
        return "[" + num.reduce((s, n, i) => s + (i > 0 ? "," : "") + frac_sqrt_to_str(n, total), "") + "]";
    }
    else {
        let cur = factor_sqrt(sum);
        let frac = (cur[0] == 1 ? [num, 1] : factor_frac(num, cur[0]));
        return (frac[0] < 0 ? "- " : "") + Math.abs(frac[0]) + "/(" + (frac[1] != 1 ? frac[1] + " " : "") + (cur[1] != 1 ? "sqrt(" + cur[1] + ")" : "") + ")";
    }
}

/**
 * Convert string to string matrix
 * @param {string} s The string
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {string[][]}
 */
export function str_to_str_mat(s = "", row = ",", col = ",", ol = "[", or = "]", il = "[", ir = "]") {
    let str = get_str(s);
    if (str.trim() == "") return [[]];
    if (row && col) {
        str = trim(str, [ol, or]);
        str = trim(str, [il, ir]);
        let list = [str];
        if (row != col) list = str.split(row);
        else if (ir != "") list = str.split(ir);
        else if (il != "") list = str.split(il);
        return list.map(i => trim(i, [il, ir]).split(col));
    }
    else if (row) {
        if (str.includes("\t")) return str_to_str_mat(s, row, "\t", ol, or, il, ir);
        else if (str.includes(";")) return str_to_str_mat(s, row, "\t", ol, or, il, ir);
        else if (str.includes(",")) return str_to_str_mat(s, row, "\t", ol, or, il, ir);
        else return str_to_str_mat(s, row, " ", ol, or, il, ir);
    }
    else {
        if (str.includes("\n")) return str_to_str_mat(s, "\n", col, ol, or, il, ir);
        else if (str.includes(";")) return str_to_str_mat(s, ";", col, ol, or, il, ir);
        else return str_to_str_mat(s, " ", col, ol, or, il, ir);
    }
}

/**
 * Special page version string to string matrix
 * @param {string} s The string
 * @returns {string[][]}
 */
export function str_to_str_mat_line(s = "", comma = ",") {
    let mat = str_to_str_mat(s, "\n", comma);
    remove_from_arr(mat);
    return mat;
}

/**
 * Convert string to string array
 * @param {string} s The string
 * @param {string[]|string} sep The separators
 * @param {string[]|string} left The left brackets
 * @param {string[]|string} right The right brackets
 * @param {number} cur Current depth
 * @returns {any}
 */
export function str_to_str_arr(s = "", sep = [","], left = "[", right = "]", cur = 0) {
    let str = get_str(s);
    if (str.trim() == "") return [];
    str = trim(str, [get_i(left, cur, ""), get_i(right, cur, "")]);
    if (!is_vec(sep) || sep.length - 1 == cur) return str.split(get_i(sep, cur));
    else {
        let list = [str];
        if (get_i(sep, cur, "") != get_i(sep, cur + 1)) list = str.split(get_i(sep, cur));
        else if (get_i(left, cur, "") != "") list = str.split(get_i(left, cur, ""));
        else if (get_i(right, cur, "") != "") list = str.split(get_i(right, cur, ""));
        return list.map(li => str_to_str_arr(li, sep, left, right, cur + 1));
    }
}

/**
 * Remove elements from an array
 * @param {any[][][]|any[][]|any[]} mat The array
 * @param {any} remove To be removed
 * @returns {any}
 */
export function remove_from_arr(mat = [[]], remove = "") {
    if (is_mat(mat)) {
        for (let i = mat.length - 1; i > -1; i--) {
            remove_from_arr(mat[i], remove);
            if (mat[i].length == 0) mat.splice(i, 1);
        }
        if (mat.length == 0) mat.push([]);
    }
    else {
        for (let i = mat.length - 1; i > -1; i--) {
            if (mat[i] == remove || (Number.isNaN(remove) && Number.isNaN(mat[i]))) mat.splice(i, 1);
        }
    }
}

/**
 * Convert string matrix to double matrix
 * @param {string[][][]|string[][]|string[]|string} mat String array
 * @param {boolean} eva Whether to evaluate
 * @param {any} def Default (use Number.NaN to remove)
 * @returns {any}
 */
export function str_arr_to_arr(mat = [[[]]], eva = false, def = Number.NaN) {
    if (is_vec(mat)) return mat.map(mi => str_arr_to_arr(mi, eva, def));
    else {
        if (!eva) return mat.trim() == "" ? def : Number(mat);
        else return mat.trim() == "" ? def : get_eval(mat, def);
    }
}

/**
 * Convert string matrix to double matrix
 * @param {string[][]} mat String matrix
 * @param {boolean} eva Whether to evaluate
 * @param {any} def Default (use Number.NaN to remove)
 * @returns {number[][]}
 */
export function str_mat_to_mat(mat = [[]], eva = false, def = Number.NaN) {
    let list;
    if (!eva) list = mat.map(i => i.map(j => (j.trim() == "" ? def : Number(j))));
    else list = mat.map(i => i.map(j => (j.trim() == "" ? def : get_eval(j, 0))));
    remove_from_arr(list, Number.NaN);
    return list;
}

/**
 * Convert string to double matrix
 * @param {string} s The string
 * @param {boolean} eva Whether to evaluate
 * @param {string} row The row separator of each element
 * @param {string} col The column separator of each element
 * @param {string} ol The outer left bracket
 * @param {string} or The outer right bracket
 * @param {string} il The inner left bracket
 * @param {string} ir The inner right bracket
 * @returns {number[][]}
 */
export function str_to_mat(s = "", eva = false, row = ",", col = ",", ol = "[", or = "]", il = "[", ir = "]") {
    return str_mat_to_mat(str_to_str_mat(s, row, col, ol, or, il, ir), eva, 0);
}

/**
 * Convert string to double array
 * @param {string} s The string
 * @param {boolean} eva Whether to evaluate
 * @param {string[]|string} sep The separators
 * @param {string[]|string} left The left brackets
 * @param {string[]|string} right The right brackets
 * @returns {any}
 */
export function str_to_arr(s = "", eva = false, sep = [","], left = ["["], right = ["]"]) {
    return str_arr_to_arr(str_to_str_arr(s, sep, left, right), eva, 0);
}

/**
 * Special page version string to string matrix
 * @param {string} s The string
 * @returns {number[][]}
 */
export function str_to_mat_line(s = "", eva = false, comma = ",", def = Number.NaN) {
    return str_mat_to_mat(str_to_str_mat(s, "\n", comma), eva, def);
}

/**
 * Special page version string to string array
 * @param {string} s The string
 * @returns {number[][][]}
 */
export function str_to_game(s = "", eva = false, row = "\n", col = ";", ele = ",", ol = "[", or = "]", il = "[", ir = "]", el = "[", er = "]") {
    return str_arr_to_arr(str_to_str_arr(s, [row, col, ele], [ol, il, el], [or, ir, er]), eva);
}

/**
 * Special page version string to string array
 * @param {string} s The string
 * @returns {number[][][]}
 */
export function str_to_game_line(s = "", eva = false, colon = ";", comma = ",", def = Number.NaN) {
    return str_arr_to_arr(str_to_str_arr(s, ["\n", colon, comma], ["", "", "("], ["", "", ")"]), eva, def);
}

/**
 * Convert back to matrix
 * @param {string} m Copy or output from MATLAB
 * @returns 
 */
export function matlab_to_mat(m = "") {
    let s = m.trim();
    let key = "Column";
    let dot = "*";
    let equal = "=";
    let c = 1;
    if (contains(s, [key, dot, equal])) {
        let lines = s.split(/\r?\n/);
        lines.push(key);
        let lists = [];
        let i = 0;
        for (let line of lines) {
            if (line.includes(equal)) lists = [];
            else if (line.includes(dot)) c = get_num(line.substring(0, line.indexOf(dot)));
            else if (line.includes(key)) i = 0;
            else if (line.trim() != "") {
                if (lists.length > i) lists[i] += " " + line;
                else lists.push(line);
                i++;
            }
        }
        s = lists.join(";");
    }
    s = s.replace(/(?:\r\n|\r|\n)/g, ";").replace(/,|\s\s+/g, " ").replace(/\s\s+/g, " ");
    let mat = str_to_mat(s, false, ";", " ", "[", "]", "", "");
    return c == 1 ? mat : mat_mul(mat, c);
}

/**
 * Convert CSV to matrix
 * @param {string} s CVS file
 * @param {string|string[]} l Left 
 * @param {string|string[]} r Right
 * @returns {string[][]}
 */
export function csv_to_str_mat(s = "", l = "\"", r = "\"") {
    return split(get_str(s), "\n", l, r).map(si => split(si, ",", l, r, [...l, ...r]));
}

/**
 * Convert matrix to CSV
 * @param {any[][]} mat The matrix 
 */
export function mat_to_csv(mat = [[""]]) {
    let text = mat.map(mi => mi.map(mij => String(mij).includes(",") ? "\"" + String(mij) + "\"" : String(mij)));
    return mat_to_str_line(text);
}

/**
 * Convert string to string vector
 * @param {string} s The string
 * @param {string} sep The separator of each element
 * @param {string} l The left bracket
 * @param {string} r The right bracket
 * @returns {string[]}
 */
export function str_to_str_vec(s = "", sep = ",", l = "[", r = "]") {
    let str = get_str(s);
    if (str == "") return [];
    if (sep) {
        str = trim(str, [l, r]);
        return str.split(sep);
    }
    else {
        if (str.includes("\n")) return str_to_str_vec(s, "\n", l, r);
        else if (str.includes("\t")) return str_to_str_vec(s, "\t", l, r);
        else if (str.includes(";")) return str_to_str_vec(s, ";", l, r);
        else if (str.includes(",")) return str_to_str_vec(s, ",", l, r);
        else return str_to_str_vec(s, " ", l, r);
    }
}

/**
 * Convert string vector to double vector
 * @param {string[]} vec String matrix
 * @param {boolean} eva Whether to evaluate
 * @returns {number[]}
 */
export function str_vec_to_vec(vec = [], eva = false, def = Number.NaN) {
    let list = [];
    if (!eva) list = vec.map(i => (i.trim() == "") ? def : Number(i));
    else list = vec.map(i => (i.trim() == "" ? def : get_eval(i, 0)));
    remove_from_arr(list, Number.NaN);
    return list;
}

/**
 * Convert string to double vector
 * @param {string} s The string
 * @param {boolean} eva Whether to evaluate
 * @param {string} sep The separator of each element
 * @param {string} l The left bracket
 * @param {string} r The right bracket
 * @returns {number[]}
 */
export function str_to_vec(s = "", eva = false, sep = ",", l = "[", r = "]") {
    return str_vec_to_vec(str_to_str_vec(s, sep, l, r), eva);
}

/**
 * Convert string to decision tree
 * @param {string[]} list The string
 * @param {string} left If
 * @param {string} right Else
 * @param {string} ignore Else If
 * @param {string} vary The variable X
 * @param {string} compare The comparison <= or >=
 * @param {string} label The label Return
 * @param {number} current The current index
 * @returns {object}
 */
export function list_to_d_tree(list = [], left = "if", right = "else", ignore = "else if", vary = "x", compare = "<=", label = "return", current = 0) {
    if (current == 0) {
        list = list.map(l => l.trim());
        let text = list.join("\n").toLowerCase().replace(/\(|\)/g, "").replace(/\nreturn/g, " return");
        list = text.split("\n");
    }
    else if (current < 0 || current >= list.length) return { label: 0 };
    let cur = list[current].trim();
    let root = {};
    if (cur.startsWith(ignore)) return list_to_d_tree(list, left, right, ignore, vary, compare, label, current + 1);
    else if (cur.startsWith(left)) {
        let x = get_num(substring_between(cur, vary, compare).trim(), 0);
        let t = get_num(substring_between(cur, compare, label).trim(), 0);
        root.variable = x - 1;
        root.threshold = t;
        if (cur.includes(label)) {
            let y = get_num(substring_between(cur, label, "").trim(), 0);
            root.left = { label: y };
        }
        else root.left = list_to_d_tree(list, left, right, ignore, vary, compare, label, current + 1);
        let match = find_match(list, current, left, right, ignore);
        if (match < 0) return { label: 0 };
        root.right = list_to_d_tree(list, left, right, ignore, vary, compare, label, match);
        return root;
    }
    else if (cur.startsWith(right)) {
        if (cur.includes(label)) {
            let y = get_num(substring_between(cur, label, "").trim(), 0);
            return { label: y };
        }
        else return list_to_d_tree(list, left, right, ignore, vary, compare, label, current + 1);
    }
    else return list_to_d_tree(list, left, right, ignore, vary, compare, label, current + 1);
}

/**
 * Find the match of the decision tree
 * @param {string[]} list The string
 * @param {number} current The current index
 * @param {string} left If
 * @param {string} right Else
 * @param {string} ignore Else If
 * @returns {number}
 */
export function find_match(list = [], current = 0, left = "if", right = "else", ignore = "else if") {
    let cur = "";
    let match = 0;
    for (let i = current + 1; i < list.length; i++) {
        cur = list[i].trim().toLowerCase();
        if (cur.startsWith(ignore)) match += 0;
        else if (cur.startsWith(left)) match++;
        else if (cur.startsWith(right)) match--;
        if (match < 0) return i;
    }
    return -1;
}

/**
 * Find the variable in the list
 * @param {string[]} list The string
 * @param {string[]} vars The list of variables
 * @param {string} left If
 * @param {string} vary The variable X
 * @param {string} compare The comparison <= or >=
 * @returns {boolean}
 */
export function var_of_list(list = [], vars = [], left = "if", vary = "x", compare = "<=") {
    let n = list.length;
    let sv = vars.map(v => String(v).trim());
    for (let i = 0; i < n; i++) {
        let line = list[i].trim().toLowerCase().replace(/\(|\)/g, "");
        if (line.startsWith(left)) {
            if (line.includes(vary) || line.includes(compare)) {
                let cur = substring_between(line, vary, compare).trim();
                if (!sv.includes(cur)) return false;
            }
        }
    }
    return true;
}

/**
 * Compute the depth of the decision tree represented by the list
 * @param {string[]} list The string
 * @param {string} left If
 * @param {string} right Else
 * @param {string} ignore Else If
 * @returns {number}
 */
export function depth_of_list(list = [], left = "if", right = "else", ignore = "else if") {
    let n = list.length;
    let cur = 0;
    let max = 0;
    let level = [];
    for (let i = 0; i < n; i++) {
        let line = list[i].trim().toLowerCase();
        if (line.startsWith(ignore)) cur += 0;
        else if (line.startsWith(left)) {
            cur++;
            level.push(1);
        }
        else if (line.startsWith(right)) {
            if (cur < 1) return -1;
            while (cur > 0 && level[cur - 1] == 0) {
                cur--;
                level.pop();
            }
            level[cur - 1] = 0;
        }
        max = Math.max(cur, max);
    }
    while (cur > 0 && level[cur - 1] == 0) {
        cur--;
        level.pop();
    }
    if (cur != 0) return -1;
    return max;
}
//#endregion

//#region Vector operations
/**
 * Find the value corresponding to the string starts with
 * @param {string} search The string to search
 * @param {object|string[]|string[][]} type List of beginnings
 * @param {any[]} value List of values to return
 * @param {any} def Default 
 * @returns 
 */
export function search_start(search = "", type = [], value = type, def = 0) {
    if (is_vec(type)) {
        let n = Math.min(type.length, value.length);
        for (let i = 0; i < n; i++) {
            if (starts_with(search, type[i])) return value[i];
        }
        return def;
    }
    else {
        for (let key in type) {
            if (starts_with(search, key)) return type[key];
        }
        return def;
    }
}

/**
 * Increment x[j] by dx
 * @param {number[]} x The list
 * @param {number|number[]} j Index to increment 
 * @param {number} dx Increment by 
 * @returns {any}
 */
export function incr(x = [0, 0], j = 0, dx = 1) {
    if (!is_vec(j)) incr(x, [j], dx);
    else return x.map((v, i) => j.includes(i) ? v + dx : v);
}

export function get_rank(x = [0], y = 0, start = 0) {
    return x.reduce((s, xi) => s + (y > xi ? 1 : 0), start);
}

export function map_to_rank(x = [0], incr = true, unique = false) {
    let y = unique ? [... new Set(x)] : x;
    if (incr) return x.map(xi => get_rank(y, xi));
    else return x.map(xi => y.length - 1 - get_rank(y, xi));
}

/**
 * Reverse copy of array
 * @param {any[]} y The array 
 */
export function reverse(y = []) {
    let n = y.length - 1;
    return y.map((_, i) => y[n - i]);
}


/**
 * Encode string by 1, 2, 3, ...
 * @param {string[]|string[][]} x The matrix
 * @param {string[]} list The ordering of the categories
 * @returns {any}
 */
export function encode_str(x = [[]], list = get_cat(x)) {
    if (is_mat(x)) return x.map(xi => xi.map(xij => index_of(list, xij)));
    else return x.map(xi => index_of(list, xi));
}


/**
 * Find the index (single element)
 * @param {any[]} a Search from
 * @param {any|any[]} b Search this
 * @returns {any}
 */
export function index_of(a = [], b = 0) {
    if (is_vec(b)) return b.map(bi => index_of(a, bi));
    else return a.findIndex(ai => (ai == b));
}

/**
 * Find the indices (return an array)
 * @param {any[]} a Search from
 * @param {any|any[]} b Search this
 * @param {boolean} contain Whether to check contain
 * @returns {any}
 */
export function indices_of(a = [], b = 0, contain = false) {
    if (is_vec(b)) return b.map(bi => indices_of(a, bi));
    else {
        let ind = [];
        for (let i in a) {
            if (a[i] == b || (contain && a[i].includes(b))) ind.push(i);
        }
        return ind;
    }
}

/**
 * Find the string in a that b contains
 * @param {string} b The complete string
 * @param {string[]} a The list of substrings
 * @param {any} def Default: either [] (return all) or a string (return first).
 */
export function contains_which(b = "", a = [""], def = []) {
    let list = a.filter(ai => b.includes(ai));
    if (is_vec(def)) return list;
    else return list.length > 0 ? list[0] : def;
}

/**
 * Find the index
 * @param {any[]} a Search from
 * @param {any} b Search this
 */
export function pad_index_of(a = [], b = "", first = true) {
    if (first) {
        for (let i = 0; i < a.length; i++) {
            if (a[i] == b) return i;
        }
        return a.length;
    }
    else {
        for (let i = a.length - 1; i > -1; i--) {
            if (a[i] == b) return i;
        }
        return -1;
    }
}

/**
 * Count the fraction of things that are equal
 * @param {any} a First vector or matrix
 * @param {any} b Second vector or matrix
 * @param {number} d Rounding
 * @returns {number} 
 */
export function accuracy(a = [], b = [], d = -1) {
    return count_equal(a, b, d) / Math.min(a.length, b.length);
}

/**
 * Count the number of things that are equal
 * @param {any} a First vector or matrix
 * @param {any} b Second vector or matrix
 * @param {number} d Rounding
 * @returns {number} 
 */
export function count_equal(a = [], b = [], d = -1) {
    if (!is_vec(a) && !is_vec(b)) {
        if (d < 0) return a == b ? 1 : 0;
        else return close_to(a, b, d) ? 1 : 0;
    }
    else if (is_vec(a) && is_vec(b)) {
        if (a.length > b.length) return count_equal(b, a, d);
        return a.reduce((s, ai, i) => s + count_equal(ai, b[i], d), 0);
    }
    else if (is_vec(b)) return count_equal(b, a, d);
    else if (is_vec(a)) return a.reduce((s, ai) => s + count_equal(ai, b, d), 0);
    return 0;
}

/**
 * Find the maximum difference between two vectors
 * @param {any} a First vector or matrix
 * @param {any} b Second vector or matrix
 * @returns {number} 
 */
export function max_diff(a = [], b = []) {
    if (is_vec(a) && is_vec(b)) {
        if (a.length <= b.length) return Math.max(...a.map((ai, i) => max_diff(ai, b[i])));
        else return Math.max(...b.map((bi, i) => max_diff(a[i], bi)));
    }
    else if (is_vec(a)) return Math.max(...a.map(ai => max_diff(ai, b)));
    else if (is_vec(b)) return Math.max(...b.map(bi => max_diff(a, bi)));
    else return Math.abs(a - b);
}

/**
 * Randomly replace items in a list
 * @param {any[]} list The list 
 * @param {any} x Replace with
 * @param {number} p Probability to replace 
 * @param {number} least Least number of elements to wait
 */
export function replace_elements(list = [], x = " ", p = 0.5, least = 0) {
    let n = list.length;
    let run = 0;
    for (let i = 0; i < n; i++) {
        if (run >= least && rand() > p) {
            list[i] = x;
            run = 0;
        }
        else run++;
    }
}

/**
 * Sequence of dates (this year)
 * @param {string} a From
 * @param {string} b To
 * @param {number} by By
 * @returns {string[]}
 */
export function seq_date(a = "", b = "", by = 1) {
    let d1 = new Date(a);
    let d2 = new Date(b);
    d1.setFullYear(new Date().getFullYear());
    d2.setFullYear(d1.getFullYear());
    let st = "";
    let v1 = d1.valueOf();
    let v2 = Math.max(d2.valueOf(), v1);
    let d = 1000 * 60 * 60 * 24 * Math.max(Math.floor(by), 1);
    let list = [];
    while (v1 <= v2) {
        st = new Date(v1).toDateString();
        list.push(st.substring(st.indexOf(" "), st.lastIndexOf(" ")));
        v1 = v1 + d;
    }
    return list;
}

/**
 * Generate a sequence from a to b step d
 * @param {number|string} a Start
 * @param {number|string} b End
 * @param {number} d Increment
 * @param {number} n Number of elements (if d = 0)
 * @returns {any}
 */
export function seq(a = -1, b = 1, d = 1, n = 10) {
    if (typeof a == "string" || typeof b == "string") {
        if (String(a).includes(" ") && String(b).includes(" "))
            return seq_date(String(a), String(b), d);
        else {
            let from = (a + " ").charCodeAt(0);
            let to = (b + " ").charCodeAt(0);
            return seq(from, to, 1).map(si => String.fromCharCode(si));
        }
    }
    else {
        let nx = (d == 0 ? n : (Math.ceil((b - a) / d) + 1));
        let dx = (d == 0 ? (b - a) / (n - 1) : d);
        let array = Array.from({ length: nx }, (_, i) => a + dx * i);
        array[nx - 1] = b;
        return array;
    }
}

/**
 * Generate a sequence from x0 to x1 step dx and y0 to y1 step dy
 * @param {number} x0 Top left
 * @param {number} x1 Top right
 * @param {number} dx Incr
 * @param {number} nx Number if dx = 0;
 * @param {number} y0 Bottom left
 * @param {number} y1 Top left
 * @param {number} dy Incr
 * @param {number} ny Number if dy = 0;
 * @returns {any}
 */
export function double_seq(x0 = -1, x1 = 1, dx = 1, nx = 10, y0 = -1, y1 = 1, dy = 0.1, ny = 10) {
    let nny = (dy == 0 ? ny : Math.floor((y1 - y0) / dy) + 1);
    let nnx = (dx == 0 ? nx : Math.floor((x1 - x0) / dx) + 1);
    let ddy = (dy == 0 ? (y1 - y0) / (ny - 1) : dy);
    let ddx = (dx == 0 ? (x1 - x0) / (nx - 1) : dx);
    let array = Array.from({ length: nnx }, (_, i) => Array.from({ length: nny }, (_, j) => [x0 + ddx * i, y0 + ddy * j]));
    for (let i = 0; i < nny; i++) array[nnx - 1][i][0] = x1;
    for (let i = 0; i < nnx; i++) array[i][nny - 1][1] = y1;
    return array;
}
/**
 * Get the index of the elements of x equal to y
 * @param {any[]} x The list
 * @param {any} y Select which element
 * @param {any[]} def Default if no element
 * @param {number} shift Shift index by
 * @returns {any}
 */
export function get_index(x = [0], y = 0, def = [], shift = 0) {
    let list = x.reduce((s, xi, i) => xi == y ? [...s, i + shift] : s, []);
    if (list.length == 0) return def;
    else return list;
}

/**
 * Find the index of the sorted array
 * @param {any[]} x The list
 * @returns {any}
 */
export function index_sort(x = [], incr = true) {
    let len = x.length;
    if (len && len > 0) {
        let ind = seq(0, len - 1, 1);
        return ind.sort((a, b) => (incr ? 1 : -1) * (x[a] > x[b] ? 1 : (x[a] < x[b] ? -1 : 0)));
    }
}


export function push_index(list = [], start = 0, step = 1, cycle = true) {
    let last = list.slice(list.length - step);
    for (let i = list.length - step - 1; i >= start; i--) list[i + step] = list[i];
    if (cycle) last.forEach((l, i) => list[start + i] = l);
    return list;
}

/**
 * Map list by perm list[i] => perm[list[i]]
 * @param {number[]} list The index list
 * @param {number[]} perm The permutation i => perm[i]
 * @returns {any}
 */
export function map_index(list = [], perm = [], inverse = false) {
    if (!inverse) return list.map(l => (l < 0 || l >= perm.length) ? l : perm[l]);
    else return list.map(l => perm.includes(l) ? perm.indexOf(l) : l);
}

/**
 * Check if i is an index
 * @param {number} i The index
 * @param {any[]} list The list
 * @returns {any}
 */
export function is_index(i = 0, list = []) {
    return list.length && i >= 0 && i < list.length;
}

/**
 * Reverse permute return x[pi]
 * @param {any[]} x The list 
 * @param {number[]} pi The permutation 
 * @returns {any[]}
 */
export function reverse_permute(x = [0], pi = [0]) {
    let reverse = clone(x);
    for (let i = 0; i < pi.length; i++) reverse[i] = x[pi[i]];
    return reverse;
}

/**
 * Get the unique elements in array
 * @param {any[]} x The array
 * @returns {any[]}
 */
export function get_unique(x = [0]) {
    let nx = [];
    for (let i = x.length - 1; i >= 0; i--) {
        if (!nx.includes(x[i])) nx.push(x[i]);
    }
    return nx;
}

/**
 * The number of unique elements in array
 * @param {any[]} x The array
 * @returns {number}
 */
export function count_unique(x = [0]) {
    let u = get_unique(x);
    return u.length;
}

/**
 * Find the first y the appears in x
 * @param {any[]} x The search list
 * @param {any|any[]} y Priority key
 * @param {number} def Default index
 * @returns {any}
 */
export function first_in_list(x = [0], y = [0], def = 0) {
    if (is_vec(y)) {
        for (let yi of y) {
            if (x.includes(yi)) return yi;
        }
    }
    else if (x.includes(y)) return y;
    return x[def];
}

/**
 * Remove duplicates
 * @param {any[]} x The list
 * @returns {any[]}
 */
export function to_set(x = [0]) {
    return x.reduce((s, i) => add_to_set(s, i), []);
}

/**
 * If i is not in x, add i to x 
 * @param {any[]} x The list
 * @param {any} i index
 * @returns {any[]}
 */
export function add_to_set(x = [0], i = 0) {
    if (!x.includes(i)) x.push(i);
    return x;
}

/**
 * Rotate the array to the right (negative for left rotation)
 * @param {any[]} a The array
 * @param {number} s Rotation to the right
 * @returns {any}
 */
export function rotate(a = [0], s = 1) {
    let na = a.length;
    let n;
    if (s < 0) n = na + s;
    else n = s;
    return [...a.slice(na - n, na), ...a.slice(0, na - n)];
}
/**
 * Check if a is a rotation of b
 * @param {any[]} a First array
 * @param {any[]} b Second array
 * @returns {any}
 */
export function is_rotation(a = [0], b = [0]) {
    if (a.length != b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (String(rotate(a, i)) == String(b)) return true;
    }
    return false;
}

/**
 * List the smallest k indices
 * @param {number[]} x The list 
 * @param {number} k Number of indices
 * @returns {number[]}
 */
export function arg_min_k(x = [0], k = 1) {
    if (k == 1) return [arg_min(x)];
    else if (k >= x.length) return arg_sort(x, true);
    else {
        let n = x.length;
        let top = [];
        for (let i = 0; i < k; i++) heap_push(top, [i, x[i]], true, 1);
        for (let i = k; i < n; i++) {
            if (x[i] < top[0][1]) {
                heap_pop(top, true, 1);
                heap_push(top, [i, x[i]], true, 1);
            }
        }
        let out = [];
        for (let i = 0; i < k; i++) out.unshift(heap_pop(top, true, 1)[0]);
        return out;
    }
}

/**
 * List the largest k indices
 * @param {number[]} x The list 
 * @param {number} k Number of indices
 * @returns {number[]}
 */
export function arg_max_k(x = [0], k = 1) {
    if (k == 1) return [arg_max(x)];
    else if (k >= x.length) return arg_sort(x, false);
    else {
        let n = x.length;
        let top = [];
        for (let i = 0; i < k; i++) heap_push(top, [i, x[i]], false, 1);
        for (let i = k; i < n; i++) {
            if (x[i] > top[0][1]) {
                heap_pop(top, false, 1);
                heap_push(top, [i, x[i]], false, 1);
            }
        }
        let out = [];
        for (let i = 0; i < k; i++) out.unshift(heap_pop(top, false, 1)[0]);
        return out;
    }
}

/**
 * Heapify a list to maintain the heap property
 * @param {any[]} x The list
 * @param {number} i The index of the root of the subtree
 * @param {boolean} max Whether to maintain a max heap
 * @param {boolean} down Whether to heapify down or up
 * @param {string} value The value to heapify
 */
export function heapify(x = [0], i = 0, max = true, down = true, value = "") {
    if (down) {
        let n = x.length;
        let extreme = i;
        let l = 2 * i + 1;
        let r = 2 * i + 2;
        if (l < n && ((max && (value ? x[l][value] > x[extreme][value] : x[l] > x[extreme])) || (!max && (value ? x[l][value] < x[extreme][value] : x[l] < x[extreme])))) extreme = l;
        if (r < n && ((max && (value ? x[r][value] > x[extreme][value] : x[r] > x[extreme])) || (!max && (value ? x[r][value] < x[extreme][value] : x[r] < x[extreme])))) extreme = r;
        if (extreme != i) {
            [x[i], x[extreme]] = [x[extreme], x[i]];
            heapify(x, extreme, max, true, value);
        }
    }
    else {
        let parent = Math.floor((i - 1) / 2);
        if (i > 0 && ((max && (value ? x[i][value] > x[parent][value] : x[i] > x[parent])) || (!max && (value ? x[i][value] < x[parent][value] : x[i] < x[parent])))) {
            [x[i], x[parent]] = [x[parent], x[i]];
            heapify(x, parent, max, false, value);
        }
    }
}

/**
 * Pop the root of the heap
 * @param {any[]} x The list
 * @param {boolean} max Whether to maintain a max heap
 * @param {string} value The value to heapify
 * @returns {any}
 */
export function heap_pop(x = [0], max = true, value = "") {
    let n = x.length;
    let root = x[0];
    x[0] = x[n - 1];
    x.pop();
    heapify(x, 0, max, true, value);
    return root;
}

/**
 * Push a value onto the heap
 * @param {any[]} x The list
 * @param {any} val The value to push
 * @param {boolean} max Whether to maintain a max heap
 * @param {string} value The value to heapify
 */
export function heap_push(x = [0], val = 0, max = true, value = "") {
    x.push(val);
    heapify(x, x.length - 1, max, false, value);
}

/**
 * Sort
 * @param {number[]} x The list of numbers
 * @param {boolean} incr 0, 1, ... 
 * @returns {any}
 */
export function sort(x = [0], incr = true) {
    return x.sort((incr ? (a, b) => a - b : (a, b) => b - a));
}

/**
 * Sort and return arg
 * @param {number[]} x The list of numbers
 * @param {boolean} incr 0, 1, ...
 * @returns {number[]}
 */
export function arg_sort(x = [0], incr = true) {
    let ix = x.map((xi, i) => [xi, i]);
    if (incr) ix.sort((a, b) => a[0] - b[0]);
    else ix.sort((a, b) => b[0] - a[0]);
    return ix.map(xi => xi[1]);
}
//#endregion

//#region Matrix operations
/**
 * Insert a row
 * @param {any[][]} x Matrix
 * @param {any[]} y Row
 * @param {number} i Position
 * @returns {any[][]}
 */
export function insert_row(x = [[0]], y = [0], i = x.length) {
    x.splice(i, 0, y);
    return x;
}

/**
 * Insert a column
 * @param {any[][]} x Matrix
 * @param {any[]} y Column
 * @param {number} i Position
 * @returns {any[][]}
 */
export function insert_col(x = [[0]], y = [0], i = x[0].length) {
    x.forEach((xi, j) => xi.splice(i, 0, get_i(y, j, 0)));
    return x;
}

/**
 * Remove a row
 * @param {any[][]} x Matrix
 * @param {number} i Position
 * @returns {any[][]}
 */
export function remove_row(x = [[0]], i = 0) {
    return x.splice(i, 1);
}

/**
 * Remove a column
 * @param {any[][]} x Matrix
 * @param {number} i Position
 * @returns {any[][]}
 */
export function remove_col(x = [[0]], i = 0) {
    let col = [];
    x.forEach(xi => col.push(xi.splice(i, 1)));
    return col;
}

/**
 * Remove columns and rows with sum less than c
 * @param {any[][]} x The matrix 
 * @returns {any[][]}
 */
export function remove_negative_row_col(x = [[0]], c = 0) {
    let rs = row_sum(x);
    let cs = col_sum(x);
    let rows = [];
    let cols = [];
    for (let i = 0; i < rs.length; i++) {
        if (rs[i] >= c) rows.push(i);
    }
    for (let i = 0; i < cs.length; i++) {
        if (cs[i] >= c) cols.push(i);
    }
    return get_ij(x, rows, cols);
}

/**
 * Generate an n xx m xx p matrix filled with x (number, string, function)
 * @param {any} x The number or string to fill
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @param {number} p Number of elements
 * @returns {any}
 */
export function rep(x = 0, n = 2, m = 0, p = 0) {
    if (n <= 0) return [];
    else if (m <= 0) {
        if (typeof x == "function") return Array(n).fill(0).map((_, i) => x(i));
        else return Array(n).fill(x);
    }
    else if (p <= 0) {
        if (typeof x == "function") return Array(n).fill(0).map((_, i) => Array(m).fill(0).map((_, j) => x(i, j)));
        else if (is_vec(m)) return Array(n).fill(0).map((_, i) => rep(x, get_i(m, i, 0)));
        else return Array(n).fill(0).map(() => rep(x, m));
    }
    else {
        if (typeof x == "function") return Array(n).fill(0).map((_, i) => Array(m).fill(0).map((_, j) => Array(p).fill(0).map((_, k) => x(i, j, k))));
        else if (is_vec(m) && is_vec(p)) return Array(n).fill(0).map((_, i) => rep(x, get_i(m, i, 0), get_i(p, i, 0)));
        else if (!is_vec(m) && is_vec(p)) return Array(n).fill(0).map((_, i) => rep(x, m, get_i(p, i, 0)));
        else if (!is_vec(p) && is_vec(m)) return Array(n).fill(0).map((_, i) => rep(x, get_i(m, i, 0), p));
        else if (!is_vec(p) && !is_vec(m)) return Array(n).fill(0).map(() => rep(x, m, p));
    }
}

/**
 * Zero array same as rep but rectangular
 * @param {number|number[]} n Size
 * @param {any} zero Fill
 * @param {number} c Aux variable
 * @param {number[]} d Aux variable
 * @returns 
 */
export function zeros(n = [], zero = 0, c = 0, d = []) {
    if (!is_vec(n)) return Array(n).fill(zero);
    else if (c >= n.length) return zero;
    else {
        let nc = is_vec(n[c]) ? get_in(n[c], d, 0) : n[c];
        let a = Array(nc);
        for (let i = 0; i < nc; i++) a[i] = zeros(n, zero, c + 1, [...d, i]);
        return a;
    }
}

/**
 * Get an element of a 3D array
 * @param {any} x Any array
 * @param {number|string|number[]|string[]} i Row number
 * @param {number|string|number[]|string[]} j Column number
 * @param {number|string|number[]|string[]} k Element number
 * @returns {any}
 */
export function get_ijk(x = undefined, i = 0, j = 0, k = 0, def = undefined, force = false) {
    if (is_vec(i)) return i.map(ii => get_ijk(x, ii, j, k, def, force));
    else return get_ij(get_i(x, i, def, force), j, k, def, force);
}

/**
 * Get an element of a 2D array
 * @param {any} x Any array
 * @param {number|string|number[]|string[]} i Row number
 * @param {number|string|number[]|string[]} j Column number
 * @param {any} def Default
 * @returns {any}
 */
export function get_ij(x = undefined, i = 0, j = 0, def = undefined, force = false) {
    if (is_vec(i)) return i.map(ii => get_ij(x, ii, j, def, force));
    else return get_i(get_i(x, i, def, force), j, def, force);
}

/**
 * Get an element of a 1D array
 * @param {any} x Any array
 * @param {number|string|number[]|string[]} i Row number (can be a vector)
 * @param {any} def Default
 * @param {boolean} force Force the array to be in range [0 ... len - 1]
 * @returns {any}
 */
export function get_i(x = undefined, i = 0, def = undefined, force = false) {
    if (is_vec(i)) return i.map(ii => get_i(x, ii, def, force));
    let ind = force ? to_index(i, x) : i;
    return (x != undefined ? ((typeof x != "string" && x[ind] != undefined) ? x[ind] : (typeof x == typeof def ? x : def)) : def);
}

/**
 * Get an element of an ND array, generalizes get_i, get_ij, get_ijk
 * @param {any} x Any array 
 * @param {any} i Row number
 * @param {any} def Default 
 * @param {boolean} force Force the index in range [0 ... len - 1] 
 * @param {number} cur Always 0 
 * @returns {any} 
 */
export function get_in(x = undefined, i = [], def = undefined, force = false, cur = 0) {
    if (is_vec(i)) {
        if (cur < i.length) {
            let ind = i[cur];
            ind = force ? to_index(ind, x) : ind;
            return (x != undefined ? (x[ind] != undefined ? get_in(x[ind], i, def, force, cur + 1) : (typeof x == typeof def ? x : def)) : def);
        }
        else return x;
    }
    else return get_in(x, [i], def, force, cur);
}

/**
 * Set an element of an ND array, generalizes get_i, get_ij, get_ijk
 * @param {any} x Any array 
 * @param {any} i Row number
 * @param {any} v Any value or array 
 * @param {boolean} add Add to the value
 * @param {boolean} force Force the index in range [0 ... len - 1] 
 * @param {number} cur Always 0 
 * @returns {any} 
 */
export function set_in(x = undefined, i = [], v = undefined, add = false, force = false, cur = 0) {
    if (is_vec(i)) {
        if (cur < i.length) {
            let ind = i[cur];
            ind = force ? to_index(ind, x) : ind;
            if (cur == i.length - 1) set_in(x, ind, v, add, force);
            else if (x != undefined && x[ind] != undefined) set_in(x[ind], i, v, add, force, cur + 1);
        }
    }
    else {
        if (x != undefined && x[i] != undefined) {
            if (add) x[i] += v;
            else x[i] = v;
        }
    }
}

/**
 * Set an element of a 3D array
 * @param {any} x Any array 
 * @param {any} c Any value or array
 * @param {number|string|number[]|string[]} i Row number
 * @param {number|string|number[]|string[]} j Column number
 * @param {number|string|number[]|string[]} k Element number
 */
export function set_ijk(x = undefined, c = undefined, i = 0, j = 0, k = 0) {
    if (is_vec(i)) {
        if (is_vec(c)) i.forEach(ii => set_ijk(x, get_i(c, ii), ii, j, k));
        else i.forEach(ii => set_ijk(x, c, ii, j, k));
    }
    else if (x && x[i]) set_ij(x[i], c, j, k);
}

/**
 * Set an element of a 2D array
 * @param {any} x Any array 
 * @param {any} c Any value or array
 * @param {number|string|number[]|string[]} i Row number
 * @param {number|string|number[]|string[]} j Column number
 */
export function set_ij(x = undefined, c = undefined, i = 0, j = 0) {
    if (is_vec(i)) {
        if (is_vec(c)) i.forEach(ii => set_ij(x, get_i(c, ii), ii, j));
        else i.forEach(ii => set_ij(x, c, ii, j));
    }
    else if (x && x[i]) set_i(x[i], c, j);
}

/**
 * Set an element of a 1D array
 * @param {any} x Any array 
 * @param {any} c Any value or array
 * @param {number|string|number[]|string[]} i Row number
 */
export function set_i(x = undefined, c = undefined, i = 0) {
    if (is_vec(i)) {
        if (is_vec(c)) i.forEach(ii => set_i(x, get_i(c, ii), i));
        else i.forEach(ii => set_i(x, c, ii));
    }
    else if (x) x[i] = c;
}

/**
 * Force a number to index of a list
 * @param {number|number[]|string|string[]} n The index
 * @param {any[]} list The list
 * @param {boolean} multi Is the index from matrix
 * @param {number} cur Current level
 * @returns {any}
 */
export function to_index(n = 0, list = [], multi = false, cur = 0) {
    if (multi) {
        let ind = [];
        let z = 0;
        if (is_vec(n) && is_vec(list) && cur < n.length) {
            z = to_index(n[cur], list);
            ind.push(z);
            ind.push(...to_index(n, list[z], true, cur + 1));
        }
        return ind;
    }
    else if (is_vec(n)) return n.map(ni => to_index(ni, list));
    else if (typeof n == "string") return list[n] ? n : (list.length > 0 ? Object.keys(list)[0] : 0);
    else {
        let len = list.length;
        return (len && len > 0) ? ((~~n) % len + len) % len : 0;
    }
}

/**
 * Normalize the vector or matrix so that it sums to sum
 * @param {number[]} mat The matrix
 * @param {number} sum The target sum
 * @param {number} smooth Smoothing factor
 * @returns {any}
 */
export function normalize_sum(mat = [], sum = 1, smooth = 0) {
    let n = mat.length;
    let s = vec_sum(mat) + smooth * n;
    if (s == 0) return rep(sum / n, n);
    else return mat.map(mi => (mi + smooth) / s * sum);
}

/**
 * Normalize the vector or matrix so that each row sums to sum
 * @param {number[][]} mat The matrix
 * @param {number} sum The target sum
 * @param {number} smooth Smoothing factor
 * @returns 
 */
export function normalize_sum_by_row(mat = [[]], sum = 1, smooth = 0) {
    return mat.map(mi => normalize_sum(mi, sum, smooth));
}

/**
 * Find index of (i, j, k) element of a n by m x l array when it is flattened.
 * @param {number|number[]} i The index
 * @param {number[]} s The lengths of each dimension
 * @returns {any}
 */
export function flatten_index(i = 0, s = [1, 1]) {
    let dim = cum_prod([...s.slice(1), 1], true);
    if (is_vec(i)) return vec_dot(dim, to_index(i, zeros(s), true));
    else {
        let ind = i;
        let part = 0;
        let list = [];
        for (let d of dim) {
            part = Math.floor(ind / d);
            list.push(part);
            ind -= part * d;
        }
        return list;
    }
}

/**
 * Up, down, left, right on a grid given the current cell
 * @param {number|number[]} cur Current position
 * @param {number[]} size Size of the matrix
 * @param {boolean} wrap Whether to wrap around
 * @param {number[][]} step Step size and order
 * @returns {any}
 */
export function ud_lr(cur = 4, size = [3, 3], wrap = false, step = ud_lr_dir(size.length, false)) {
    let s;
    let flat = is_vec(cur);
    if (flat) s = cur;
    else s = flatten_index(cur, size);
    let move = [];
    let list = [];
    for (let i = 0; i < step.length; i++) {
        move = vec_add(s, step[i]);
        for (let j = 0; j < move.length; j++) {
            if (wrap) move[j] = mod(move[j], size[j]);
            else move[j] = clamp(move[j], 0, size[j]);
        }
        if (flat) list.push(move);
        else list.push(flatten_index(move, size));
    }
    return list;
}

/**
 * Fix rounding error by row
 * @param {number[][]} t The matrix 
 * @param {number} total The sum 
 * @param {number} sig significant digits
 * @returns 
 */
export function fix_round_by_row(t = [[0]], total = 1, sig = 2) {
    return t.map(ti => fix_round(ti, total, sig));
}

/**
 * Make diagonal zero and off diagonal symmetric
 * @param {number[][]} x The matrix
 */
export function fill_pair_dist_mat(x = [[0]]) {
    let n = x.length;
    for (let i = 0; i < n; i++) {
        x[i][i] = 0;
        for (let j = i + 1; j < n; j++) x[i][j] = x[j][i];
    }
}

/**
 * Diagonal matrix
 * @param {number[]} a Diagonal
 */
export function diag(a = [0]) {
    let n = a.length;
    let mat = rep(0, n, n);
    for (let i = 0; i < n; i++) mat[i][i] = a[i];
    return mat;
}

export function mat_max_by_col(x = [[0]]) {
    return x.reduce((s, xi) => s.map((si, i) => Math.max(si, xi[i])), x[0]);
}

export function mat_max_by_row(x = [[0]]) {
    return x.map(xi => Math.max(...xi));
}

export function mat_min_by_col(x = [[0]]) {
    return x.reduce((s, xi) => s.map((si, i) => Math.min(si, xi[i])), x[0]);
}

export function mat_min_by_row(x = [[0]]) {
    return x.map(xi => Math.min(...xi));
}

/**
 * Convolution between X o F
 * @param {number[][]} x Image
 * @param {number[][]} f Filter
 * @param {number} a Row
 * @param {number} b Column
 * @returns {any}
 */
export function convolution(x = [[0]], f = [[0]], a = -1, b = -1) {
    if (a >= 0 && b >= 0) {
        let k = (f.length - 1) / 2;
        let c = 0;
        for (let i = -k; i <= k; i++) {
            for (let j = -k; j <= k; j++) {
                c += get_ij(x, a + i, b + j, 0) * get_ij(f, k - i, k - j, 0);
            }
        }
        return c;
    }
    else {
        let c = rep(0, x.length, x[0].length);
        for (let i = 0; i < x.length; i++) {
            for (let j = 0; j < x[i].length; j++) {
                c[i][j] = convolution(x, f, i, j);
            }
        }
        return c;
    }
}

/**
 * Pooling of a matrix
 * @param {number[][]} x Pooling
 * @param {string} type Max or Average 
 * @param {number} n Filter window
 * @returns {number[][]}
 */
export function pooling(x = [[0]], type = "max", n = 2) {
    let p = rep(0, x.length / n, x[0].length / n);
    for (let i = 0; i < p.length; i++) {
        for (let j = 0; j < p[0].length; j++) {
            for (let k = 0; k < n; k++) {
                for (let l = 0; l < n; l++) {
                    if (type == "max" && k == 0 && l == 0) p[i][j] = x[n * i + k][n * j + l];
                    else if (type == "max") p[i][j] = Math.max(p[i][j], x[n * i + k][n * j + l]);
                    else p[i][j] += 1 / (n * n) * x[n * i + k][n * j + l];
                }
            }
        }
    }
    return p;
}

/**
 * Return column j
 * @param {any[][]} x The matrix
 * @param {number|number[]|string} j The col index, or list of indices
 * @param {boolean} exclude Whether to exclude the column
 * @returns {any}
 */
export function get_col(x = [[0]], j = 0, exclude = false) {
    if (typeof j == "number" && !exclude) return x ? x.map(s => s[j]) : [];
    else if (typeof j == "number") return get_col(x, [j], true);
    else if (typeof j == "string") {
        let list = str_to_index(j);
        if (exclude) return get_col(x, list, true);
        else return get_col(x, list);
    }
    else if (Array.isArray(j)) {
        let array = exclude ? seq(0, x[0].length - 1, 1).filter(si => !j.includes(si)) : j;
        return x ? x.map(xi => array.map(ji => get_i(xi, ji, (typeof get_ij(x, 0, 0) == "string" ? "" : 0)))) : [];
    }
}

/**
 * Replace column j by y
 * @param {any[][]} x The matrix
 * @param {number|number[]|string} j The col index, or list of indices
 * @param {any[]|any[][]} y The matrix
 * @returns {any}
 */
export function set_col(x = [[0]], j = 0, y = [0]) {
    if (typeof j == "number") return x ? x.map((si, i) => si.map((sij, k) => k == j ? y[i] : sij)) : x;
    else if (typeof j == "string") return set_col(x, str_to_index(j), y);
    else if (is_vec(j) && is_mat(y)) return x ? x.map((si, i) => si.map((sij, k) => j.includes(k) ? y[i][j.indexOf(k)] : sij)) : x;
    else if (is_vec(j)) return x ? x.map((si, i) => si.map((sij, k) => j.includes(k) ? y[j.indexOf(k)] : sij)) : x;
}

/**
 * Replace row j by y
 * @param {any[]} x The matrix
 * @param {number|number[]|string} j The row index, or list of indices
 * @param {any} y The matrix
 * @returns {any}
 */
export function set_row(x = [[0]], j = 0, y = [0]) {
    if (typeof j == "number") return x ? x.map((si, i) => i == j ? y : si) : x;
    else if (typeof j == "string") return set_row(x, str_to_index(j), y);
    else if (is_vec(j) && is_mat(x) && !is_mat(y)) return x ? x.map((si, i) => j.includes(i) ? y : si) : x;
    else if (is_vec(j)) return x ? x.map((si, i) => j.includes(i) ? y[j.indexOf(i)] : si) : x;
}

/**
 * Get the index from a list
 * @param {number[]} x The list
 * @param {number[]} j The indices
 * @returns {number[]}
 */
export function get_ind(x = [], j = []) {
    if (!is_vec(j)) return get_ind(x, [j]);
    else return j.filter(ji => is_index(ji, x));
}

/**
 * Return row j
 * @param {any[][]|any[]} x The matrix
 * @param {number|number[]|string} j The row index
 * @param {boolean} exclude Whether to exclude the column
 * @returns {any}
 */
export function get_row(x = [[0]], j = 0, exclude = false) {
    if (typeof j == "number" && !exclude) return x ? x[j] : [];
    else if (typeof j == "number") return get_row(x, [j], true);
    else if (typeof j == "string") {
        let list = str_to_index(j);
        if (exclude) return get_row(x, list, true);
        else return get_row(x, list);
    }
    else if (is_vec(j)) {
        let array = exclude ? seq(0, x[0].length - 1, 1).filter(si => !j.includes(si)) : j;
        return x ? array.map(ji => x[ji]) : [];
    }
}

/**
 * Copy vector or matrix
 * @param {any[]} from Copy from
 * @param {any[]} too Copy to
 * @returns {any}
 */
export function copy_to(from = [[]], too = [[]]) {
    let n = Math.min(from.length, too.length);
    if (is_mat(from) && is_mat(too)) {
        let m = 0;
        for (let i = 0; i < n; i++) {
            m = Math.min(from[i].length, too[i].length);
            for (let j = 0; j < m; j++) {
                too[i][j] = from[i][j];
            }
        }
    }
    else if (is_vec(from) && is_vec(too)) {
        for (let i = 0; i < n; i++) too[i] = from[i];
    }
}

/**
 * Clone an array
 * @param {any} x The matrix
 * @returns {any}
 */
export function clone(x) {
    if (is_mat(x)) return x.map(xi => clone(xi));
    else if (is_vec(x)) return x.map(xi => xi);
    else return x;
}

/**
 * Transpose flip y
 * @param {any[][]} x Matrix 
 * @returns {any}
 */
export function transpose_flip_y(x = [[0]]) {
    return x[0].map((_, i) => x.map(row => row[row.length - i - 1]));
}

/**
 * The maximum of column j
 * @param {number[][]} x The matrix
 * @param {number} j The col index
 * @returns {any}
 */
export function max_by_col(x = [[0]], j = -1) {
    if (j >= 0) return x.reduce((s, i) => Math.max(s, i[j]), x[0][j]);
    else return x[0].map((_, i) => max_by_col(x, i));
}

/**
 * The minimum of column j
 * @param {number[][]} x The matrix
 * @param {number} j The col index
 * @returns {any}
 */
export function min_by_col(x = [[0]], j = -1) {
    if (j >= 0) return x.reduce((s, i) => Math.min(s, i[j]), x[0][j]);
    else return x[0].map((_, i) => min_by_col(x, i));
}

/**
 * The maximum and minimum of column j
 * @param {number[][]} x The matrix
 * @param {number} j The col index
 * @returns {any}
 */
export function ext_by_col(x = [[0]], j = -1) {
    if (j >= 0) return x.reduce((s, i) => [Math.min(s[0], i[j]), Math.max(s[1], i[j])], [x[0][j], x[0][j]]);
    else return x[0].map((_, i) => ext_by_col(x, i));
}

/**
 * Min and max of an array
 * @param {number|number[]|number[][]|number[][][]} x Array
 * @param {boolean} inf Whether to exclude infinite
 * @returns {number[]}
 */
export function ext(x = [[0]], inf = false) {
    if (is_vec(x)) {
        let et = x.map(xi => ext(xi));
        let mx = et[0][0];
        let mn = et[0][1];
        for (let eti of et) {
            if (eti[1] > mx && (!inf || isFinite(eti[1]))) mx = eti[1];
            if (eti[0] < mn && (!inf || isFinite(eti[0]))) mn = eti[0];
        }
        return [mn, mx];
    }
    else return [x, x];
}

/**
 * Min and max of an array centered around a value
 * @param {number|number[]|number[][]|number[][][]} x Array
 * @param {number} center The center value
 * @param {boolean} inf Whether to exclude infinite
 * @returns {number[]}
 */
export function ext_centered(x = [[0]], center = 0, inf = false) {
    let et = ext(x, inf);
    let dx = Math.max(Math.abs(et[0] - center), Math.abs(et[1] - center))
    return [center - dx, center + dx];
}

/**
 * The range (max - min) of column j
 * @param {number[][]} x The matrix
 * @param {number} j The col index
 * @returns {any}
 */
export function range_by_col(x = [[0]], j = -1) {
    if (j >= 0) {
        let ext = ext_by_col(x, j);
        return ext[1] - ext[0];
    }
    else return x[0].map((_, i) => range_by_col(x, i));
}

/**
 * Sum by row
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function row_sum(x = [[0]]) {
    return x.map(row => vec_sum(row));
}

/**
 * Sum by column
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function col_sum(x = [[0]]) {
    return x.reduce((s, i) => vec_add(s, i), rep(0, x[0].length));
}

/**
 * Mean by row
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function row_mean(x = [[0]]) {
    return x.map(row => vec_sum(row) / row.length);
}

/**
 * Mean by column
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function col_mean(x = [[0]]) {
    return vec_mul(x.reduce((s, i) => vec_add(s, i), rep(0, x[0].length)), 1 / x.length);
}

/**
 * Min by column
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function col_min(x = [[0]]) {
    return x.reduce((s, i) => ele_min(s, i), x[0]);
}

/**
 * Max by column
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function col_max(x = [[0]]) {
    return x.reduce((s, i) => ele_max(s, i), x[0]);
}

/**
 * Product of vector
 * @param {number[]} x List
 * @param {number} x0 Initial 
 * @returns 
 */
export function prod(x = [], x0 = 1) {
    return x.reduce((s, xi) => s * xi, x0);
}

/**
 * Cumulative sum
 * @param {number[]} x The vector
 * @param {boolean} flip Whether to start from last element 
 * @returns {number[]}
 */
export function cum_sum(x = [], flip = false) {
    let n = x.length;
    let s = rep(0, n);
    if (flip) {
        s[n - 1] = x[n - 1];
        for (let i = n - 2; i >= 0; i++) s[i] = x[i] + s[i + 1];
    }
    else {
        s[0] = x[0];
        for (let i = 1; i < n; i++) s[i] = x[i] + s[i - 1];
    }
    return s;
}

/**
 * Cumulative product
 * @param {number[]} x The vector
 * @param {boolean} flip Whether to start from last element 
 * @returns {number[]}
 */
export function cum_prod(x = [], flip = false) {
    let n = x.length;
    let s = rep(1, n);
    if (flip) {
        s[n - 1] = x[n - 1];
        for (let i = n - 2; i >= 0; i--) s[i] = x[i] * s[i + 1];
    }
    else {
        s[0] = x[0];
        for (let i = 1; i < n; i++) s[i] = x[i] * s[i - 1];
    }
    return s;
}

/**
 * Sum over matrix
 * @param {number[]|number[][]} x The matrix 
 * @returns {number}
 */
export function mat_sum(x = [[0]]) {
    if (is_mat(x)) return x.reduce((s, xi) => s + mat_sum(xi), 0);
    else return vec_sum(x);
}

/**
* Find the number of element in an array (recursive)
 * @param {any} s List
 * @returns {number}
 */
export function n_elem(s = []) {
    if (is_vec(s)) return s.reduce((sum, si) => sum + n_elem(si), 0);
    else return 1;
}

/**
 * Find the number of element in an array (recursive)
 * @param {any} s List
 * @returns {number[]}
 */
export function n_size(s = []) {
    if (is_vec(s) && s.length) return [s.length, ...n_size(s[0])];
    else return [];
}

/**
 * Find the number of rows in a matrix
 * @param {any} s List
 * @returns {number}
 */
export function n_row(s = []) {
    if (is_vec(s)) return s.length;
    else return 1;
}

/**
 * Find the number of cols in a matrix
 * @param {any} s List
 * @returns {number}
 */
export function n_col(s = [[]], min = true, max = false) {
    if (is_mat(s)) {
        if (max) return Math.max(1, Math.max(...s.map(n_row)));
        else if (!min) return s[0].length;
        else return Math.max(1, Math.min(...s.map(n_row)));
    }
    else if (is_vec(s)) return n_row(s);
    else return 1;
}

/**
 * Check if a is a vector
 * @param {any} a The object
 * @returns {a is any[]}
 */
export function is_vec(a = undefined) {
    return Array.isArray(a);
}

/**
 * Check if a is a matrix
 * @param {any} a The object
 * @param {boolean} fast Whether to check only the first row or each row
 * @returns {a is any[][]}
 */
export function is_mat(a = undefined, fast = true) {
    if (fast) return is_vec(a) && is_vec(a[0]);
    else return is_vec(a) && a.reduce((s, ai) => s && is_vec(ai), true);
}

/**
 * Check if a is a matrix
 * @param {any} a The object
 * @param {boolean} fast Whether to check only the first row or each row
 * @returns {a is any[][][]}
 */
export function is_a3(a = undefined, fast = true) {
    if (fast) return is_vec(a) && is_mat(a[0], true);
    else return is_vec(a) && a.reduce((s, ai) => s && is_mat(ai, false), true);
}

/**
 * Combine two matrices left and right
 * @param {any[][]|any[]|any} x The left matrix
 * @param {any[][]|any[]|any} y The right matrix
 * @returns {any}
 */
export function col_bind(x = [[0]], y = [[0]]) {
    if (is_mat(x)) {
        if (is_mat(y)) return x.map((xi, i) => [...xi, ...y[i]]);
        else if (is_vec(y)) return x.map((xi, i) => [...xi, y[i]]);
        else return col_bind(x, rep(y, x.length));
    }
    else if (is_vec(x)) {
        if (is_mat(y)) return x.map((xi, i) => [xi, ...y[i]]);
        else if (is_vec(y)) return x.map((xi, i) => [xi, y[i]]);
        else return col_bind(x, rep(y, x.length));
    }
    else {
        if (is_mat(y)) return col_bind(rep(x, y.length), y);
        else if (is_vec(y)) return col_bind(rep(x, y.length), y);
        else return [x, y];
    }
}

/**
 * Combine two matrices up and down
 * @param {any[][]|any[]|any} x The left matrix
 * @param {any[][]|any[]|any} y The right matrix
 * @returns {any}
 */
export function row_bind(x = [[0]], y = [[0]]) {
    if (is_mat(x)) {
        if (is_mat(y)) return [...x, ...y];
        else if (is_vec(y)) return [...x, y];
        else return row_bind(x, rep(y, x[0].length));
    }
    else if (is_vec(x)) {
        if (is_mat(y)) return [x, ...y];
        else if (is_vec(y)) return [x, y];
        else return row_bind(x, rep(y, x.length));
    }
    else {
        if (is_mat(y)) return row_bind(rep(x, y[0].length), y);
        else if (is_vec(y)) return row_bind(rep(x, y.length), y);
        else return [[x], [y]];
    }
}

/**
 * Outer product
 * @param {number[]} a First vector
 * @param {number[]} b Second vector (transposed)
 * @returns {number[][]}
 */
export function out_dot(a = [0], b = [0]) {
    return a.map(ai => b.map(bi => ai * bi));
}

/**
 * Find the index of the maximum
 * @param {number[][]} x The array
 * @returns {any}
 */
export function arg_max_mat(x = [[0]]) {
    let ind = x.map(i => Math.max(...i));
    let i = arg_max(ind);
    let j = arg_max(x[i]);
    return [i, j];
}

/**
 * Find the index of the minimum
 * @param {number[][]} x The array
 * @returns {any}
 */
export function arg_min_mat(x = [[0]]) {
    let ind = x.map(i => Math.min(...i));
    let i = arg_min(ind);
    let j = arg_min(x[i]);
    return [i, j];
}

/**
 * Find the index of the maximum
 * @param {number[]} x The array
 * @param {boolean} all Whether to output a list
 * @param {boolean} ran Whether to output a random one
 * @returns {any}
 */
export function arg_max(x = [0], all = false, ran = false) {
    let n = x.length;
    if (!n) return all ? [] : -1;
    let im = [0];
    let mx = x[0];
    for (let i = 1; i < n; i++) {
        if (x[i] > mx) {
            mx = x[i];
            im = [i];
        }
        else if (x[i] == mx) im.push(i);
    }
    return all ? im : (ran ? rand_elem(im) : im[0]);
}

/**
 * Find the index of the minimum
 * @param {number[]} x The array
 * @returns {any}
 */
export function arg_min(x = [0], all = false, ran = false) {
    let n = x.length;
    if (!n) return all ? [] : -1;
    let im = [0];
    let mx = x[0];
    for (let i = 1; i < n; i++) {
        if (x[i] < mx) {
            mx = x[i];
            im = [i];
        }
        else if (x[i] == mx) im.push(i);
    }
    return all ? im : (ran ? rand_elem(im) : im[0]);
}

/**
 * Find the index of equal
 * @param {any[]} x The list 
 * @param {any} y The element
 * @param {boolean} all Whether to output a list
 * @param {boolean} ran Whether to output a random one 
 * @returns 
 */
export function arg_equal(x = [], y = 0, all = false, ran = false) {
    let list = [];
    let n = x.length;
    for (let i = 0; i < n; i++) {
        if (x[i] == y) list.push(i);
    }
    return all ? list : ((list.length && ran) ? rand_elem(list) : -1);
}

/**
 * Inner product a * b or (different length) [a ... d] * [b ... d]
 * @param {any[]} a First vector (transposed)
 * @param {any[]} b Second vector
 * @param {any} d Fill for shorter vector
 * @returns {number}
 */
export function vec_dot(a = [0], b = [0], d = 0) {
    if (d != 0 && a.length < b.length) return vec_dot(b, a, d);
    else if ((a.length > 1 && typeof a[0] == "number") || (b.length > 1 && typeof b[0] == "number")) {
        if (b.length > 1 && typeof b[0] != "number") return a.reduce((s, ai, i) => (ai > 0 && i < b.length) ? s + (s != "" ? d : "") + String(b[i]) : s, "");
        else if (typeof a[0] != "number") return b.reduce((s, bi, i) => (bi > 0 && i < a.length) ? s + (s != "" ? d : "") + String(a[i]) : s, "");
        else return a.reduce((w, ai, i) => w + (i < b.length ? (ai * b[i]) : (ai * d)), 0);
    }
    else return d;
}

/**
 * Vector addition a * c + b * d
 * @param {number[]|number} a First vector
 * @param {number[]|number} b Second vector
 * @param {number} c Coefficient of a
 * @param {number} d Coefficient of b
 * @returns {number[]}
 */
export function vec_add(a = [0], b = [0], c = 1, d = 1) {
    if (is_vec(a) && is_vec(b)) {
        if (a.length < b.length) return vec_add(b, a, d, c);
        else return a.map((ai, i) => c * ai + (i < b.length ? d * b[i] : 0), 0);
    }
    else if (!is_vec(a) && is_vec(b)) return b.map(bi => a * c + bi * d);
    else if (is_vec(a) && !is_vec(b)) return a.map(ai => ai * c + b * d);
    else if (!is_vec(a) && !is_vec(b)) return [a * c + b * d];
    return [];
}

/**
 * Vector multiply scalar
 * @param {number[]|number} a The vector
 * @param {number[]|number} b The scalar
 * @returns {number[]}
 */
export function vec_mul(a = [0], b = 1) {
    if (is_vec(a) && is_vec(b)) {
        if (a.length <= b.length) return a.map((ai, i) => ai * b[i]);
        else return b.map((bi, i) => bi * a[i]);
    }
    else if (is_vec(a) && !is_vec(b)) return a.map(ai => ai * b);
    else if (is_vec(b) && !is_vec(a)) return vec_mul(b, a);
    else if (!is_vec(a) && !is_vec(b)) return [a * b];
    return [];
}

export function vec_ratio(a = [0], b = [1]) {
    let n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
        if (b[i] != 0) return a[i] / b[i];
    }
    return 0;
}

export function quarter_mul(q1 = [0, 1, 0, 0], q2 = [0, 1, 0, 0]) {
    let q12 = [0, 0, 0, 0];
    q12[0] = q1[0] * q2[0] - q1[1] * q2[1] - q1[2] * q2[2] - q1[3] * q2[3];
    q12[1] = q1[0] * q2[1] + q1[1] * q2[0] + q1[2] * q2[3] - q1[3] * q2[2];
    q12[2] = q1[0] * q2[2] - q1[1] * q2[3] + q1[2] * q2[0] + q1[3] * q2[1];
    q12[3] = q1[0] * q2[3] + q1[1] * q2[2] - q1[2] * q2[1] + q1[3] * q2[0];
    return q12;
}

/**
 * Vector check equal
 * @param {any} a The vector
 * @param {any} b The other vector
 * @returns {any}
 */
export function equal(a = [0], b = [1]) {
    if (!is_vec(a) && !is_vec(b)) return a == b;
    else if (is_vec(a) && !is_vec(b)) return a.reduce((s, ai) => s && equal(ai, b), true);
    else if (is_vec(b) && !is_vec(a)) return equal(b, a);
    else if (a.length != b.length) return false;
    else return a.reduce((s, ai, i) => s && equal(ai, b[i]), true);
}

/**
 * Vector check close
 * @param {number[]} a The vector
 * @param {number[]} b The other vector
 * @param {number} d Significant digits
 * @returns {any}
 */
export function vec_close(a = [0], b = [1], d = 4) {
    if (a.length != b.length) return false;
    else return a.reduce((s, ai, i) => s && close_to(Number(ai), Number(b[i]), d), true);
}

/**
 * The most general matrix multiplication function
 * @param {number|number[]|number[][]} a 
 * @param {number|number[]|number[][]} b 
 * @param {number|number[]|number[][]} c 
 * @returns {any}
 */
export function dot(a = [], b = [], c = 1) {
    if (c != 1) return dot(dot(a, b), c);
    else {
        if (is_mat(a) && is_mat(b)) return mat_dot_mat(a, b);
        else if (is_vec(a) && is_mat(b)) return mat_dot_vec_col(b, a);
        else if (is_mat(a) && is_vec(b)) return mat_dot_vec_row(a, b);
        else if (is_vec(a) && is_vec(b)) return vec_dot(a, b);
        else if (is_mat(a)) return mat_mul(a, b);
        else if (is_mat(b)) return mat_mul(b, a);
        else if (is_vec(a)) return vec_mul(a, b);
        else if (is_vec(b)) return vec_mul(b, a);
        else return a * b;
    }
}

/**
 * Matrix multiplication
 * @param {number[][]} a The matrix
 * @param {number[][]} b The scalar
 * @returns {number[]}
 */
export function mat_dot_mat(a = [[0]], b = [[0]]) {
    let na = n_row(a);
    let ma = n_col(a, true);
    let nb = n_row(b);
    let mb = n_col(b, true);
    let mat = rep(0, na, mb);
    for (let i = 0; i < na; i++) {
        for (let j = 0; j < mb; j++) {
            for (let k = 0; k < Math.min(ma, nb); k++) mat[i][j] += a[i][k] * b[k][j];
        }
    }
    return mat;
}

/**
 * Matrix multiplication
 * @param {number|number[]|number[][]} a The matrix
 * @param {number|number[]|number[][]} b The scalar
 * @returns {any}
 */
export function mat_mul(a = [[0]], b = 1) {
    if (typeof a == "number" && typeof b != "number") return mat_mul(b, a);
    else if (typeof b == "number" && is_mat(a)) return a.map(ai => ai.map(aij => aij * b));
    else return dot(a, b);
}

/**
 * Matrix elementwise multiplication
 * @param {number|number[]|number[][]} a The matrix
 * @param {number|number[]|number[][]} b The matrix
 * @returns {any}
 */
export function ele_mul(a = [0], b = [0]) {
    if (is_vec(a) && is_vec(b)) a.map((ai, i) => ele_mul(ai, b[i]));
    else if (is_vec(b)) return ele_mul(b, a);
    else if (is_vec(a)) return a.map(ai => ele_mul(ai, b));
    else return a * b;
}

/**
 * Maximum of two vectors
 * @param {any} a First vector
 * @param {any} b Second vector
 * @returns {any}
 */
export function ele_max(a = [0], b = [0]) {
    if (is_vec(a)) return a.map((ai, i) => Math.max(ai, get_i(b, i, ai)));
    else if (is_vec(b)) return ele_max(b, a);
    else return [Math.max(a, b)];
}

/**
 * Minimum of two vectors
 * @param {any} a First vector
 * @param {any} b Second vector
 * @returns {any}
 */
export function ele_min(a = [0], b = [0]) {
    if (is_vec(a)) return a.map((ai, i) => Math.min(ai, get_i(b, i, ai)));
    else if (is_vec(b)) return ele_min(b, a);
    else return [Math.min(a, b)];
}

/**
 * Find the minimum above 0
 * @param {number[]} x The list
 * @param {number} zero Zero
 * @param {number} def If non above zero 
 * @returns 
 */
export function min_above_zero(x = [], zero = 0, def = 0) {
    let cur = x.reduce((s, xi) => (xi > zero ? Math.min(s, xi) : s), Number.POSITIVE_INFINITY);
    if (cur == Number.POSITIVE_INFINITY) return def;
    else return cur;
}

/**
 * Matrix dot row vector w x
 * @param {number[][]} w The matrix
 * @param {number[]} x The row vector
 * @param {number} d Fill if one matrix is shorter
 * @returns {any}
 */
export function mat_dot_vec_row(w = [[0]], x = [0], d = 0) {
    return w.map(i => vec_dot(i, x, d));
}

/**
 * Matrix dot col vector w' x
 * @param {number[][]} w The matrix
 * @param {number[]} x The col vector
 * @param {number} d Fill if one matrix is shorter
 * @returns {any}
 */
export function mat_dot_vec_col(w = [[0]], x = [0], d = 0) {
    return w.reduce((s, wi, i) => vec_add(s, vec_mul(wi, i < x.length ? x[i] : d)), rep(0, w[0].length));
}

/**
 * Matrix two rows dot each other
 * @param {number[][]} w The matrix
 * @param {number} i The first row
 * @param {number} j The second row
 * @returns {any}
 */
export function mat_dot_rows(w = [[0]], i = 0, j = 0) {
    return vec_dot(w[i], w[j]);
}

/**
 * Matrix two cols dot each other
 * @param {number[][]} w The matrix
 * @param {number} i The first col
 * @param {number} j The second col
 * @returns {any}
 */
export function mat_dot_cols(w = [[0]], i = 0, j = 0) {
    return w.reduce((s, wi) => s + wi[i] * wi[j], 0);
}

/**
 * Linear maximum activation
 * @param {number[]} z The input vector
 * @returns {number[]}
 */
export function linear_max(z = []) {
    let ez = z.map(i => i + 0.0001);
    let sz = vec_sum(ez);
    if (sz) return ez.map(i => i / sz);
    return rep(1 / z.length, z.length);
}

/**
 * Softmax activation
 * @param {number[]} z The input vector
 * @returns {number[]}
 */
export function soft_max(z = [0]) {
    let mz = Math.max(...z);
    let ez = z.map(i => Math.exp(i - mz));
    let sz = vec_sum(ez);
    return ez.map(i => i / sz);
}

/**
 * Logistic activation
 * @param {number|number[]} z The input
 * @returns {any}
 */
export function log_it(z = 0) {
    if (is_vec(z)) return z.map(zi => log_it(zi));
    else return 1 / (1 + Math.exp(-z));
}

/**
 * Rectified Linear Unit activation
 * @param {number|number[]} z The input
 * @returns {any}
 */
export function re_lu(z = 0) {
    if (is_vec(z)) return z.map(zi => re_lu(zi));
    else return Math.max(0, z);
}

/**
 * Hyperbolic Tangent activation
 * @param {number|number[]} z The input
 * @returns {any}
 */
export function tan_h(z = 0) {
    if (is_vec(z)) return z.map(zi => tan_h(zi));
    else return Math.tanh(z);
}

/**
 * Sum up numbers in a vector
 * @param {number[]} x The vector
 * @returns {any}
 */
export function vec_sum(x = [0]) {
    return x.reduce((s, i) => s + i, 0);
}

/**
 * Product of numbers in a vector
 * @param {number[]} x The vector
 * @returns {any}
 */
export function vec_prod(x = [0]) {
    return x.reduce((s, i) => s * i, 1);
}

/**
 * Generic sum
 * @param {function} f Function of i
 * @param {number} a From
 * @param {number} b To
 * @returns {number}
 */
export function gen_sum(f = i => i, a = 0, b = 10) {
    let sum = 0;
    for (let i = a; i <= b; i++) sum += f(i);
    return sum;
}

/**
 * Reshape an array to a matrix
 * @param {any[]} list The list
 * @param {number} row The number of rows
 * @param {number} col The number of columns
 * @param {any} add Padding
 * @param {boolean} end Pad at the beginning or end
 * @returns {any}
 */
export function reshape(list = [], row = 1, col = Math.floor(list.length / row), add = 0, end = true) {
    let mat = [];
    let n = list.length;
    let rows = (row <= 0 ? (col <= 0 ? 1 : Math.floor(n / col)) : row);
    let columns = (col <= 0 ? Math.floor(n / row) : col);
    let limit = Math.min(rows, Math.floor(n / columns));
    let pad = Math.max(0, rows * columns - n);
    let pad_limit = Math.floor(pad / columns);
    let pad_remain = Math.max(0, pad - pad_limit * columns);
    let remain = Math.max(0, n - limit * columns);
    if (!end && pad) {
        for (let i = 0; i < pad_limit; i++) mat.push(rep(add, columns));
        if (remain) mat.push([...rep(add, pad_remain), ...list.slice(0, remain)]);
    }
    for (let i = 0; i < limit; i++) mat.push(list.slice((!end ? remain : 0) + i * columns, (!end ? remain : 0) + (i + 1) * columns));
    if (end && pad) {
        if (remain) mat.push([...list.slice(n - remain, n), ...rep(add, pad_remain)]);
        for (let i = 0; i < pad_limit; i++) mat.push(rep(add, columns));
    }
    return mat;
}

/**
 * Sum up two matrices a * b + c * d TODO make this more general
 * @param {number|number[]|number[][]} a The first matrix
 * @param {number|number[]|number[][]} b The second matrix
 * @param {number} c The first coefficient
 * @param {number} d The second coefficient
 * @returns {any}
 */
export function mat_add(a = [[0]], b = [[0]], c = 1, d = 1) {
    if (is_mat(a) && is_mat(b)) return a.map((ai, i) => vec_add(ai, b[i], c, d));
    else if (is_mat(a) && !is_mat(b)) a.map(ai => vec_add(ai, b, c, d));
    else if (is_mat(b)) return mat_add(b, a, d, c);
    else if (!is_mat(a) && !is_mat(b)) return vec_add(a, b, c, d);
}

/**
 * Sum up two matrices a * b + c * d
 * @param {number[][]} a The first matrix
 * @param {number[]} b The second matrix
 * @param {number} c The first coefficient
 * @param {number} d The second coefficient
 * @returns {any}
 */
export function mat_add_vec_row(a = [[0]], b = [0], c = 1, d = 1) {
    return a.map(ai => vec_add(ai, b, c, d));
}

/**
 * Sum up two matrices a * b + c * d
 * @param {number[][]} a The first matrix
 * @param {number[]} b The second matrix
 * @param {number} c The first coefficient
 * @param {number} d The second coefficient
 * @returns {any}
 */
export function mat_add_vec_col(a = [[0]], b = [0], c = 1, d = 1) {
    let ones = rep(1, a.length);
    return a.map((ai, i) => vec_add(ai, ones, c, d * b[i]));
}

/**
 * Find the maximum element in a vector
 * @param {number[]} a The vector
 * @param {number} def If the vector is empty
 * @returns {number}
 */
export function vec_max(a = [0], def = 0) {
    if (a.length) return a[arg_max(a)];
    else return def;
}

/**
 * Find the minimum element in a vector
 * @param {number[]} a The vector
 * @param {number} def If the vector is empty
 * @returns {number}
 */
export function vec_min(a = [0], def = 0) {
    if (a.length) return a[arg_min(a)];
    else return def;
}

/**
 * Find the max in the matrix
 * @param {number[][]|number[]} a The matrix
 * @returns {any}
 */
export function mat_max(a = [[0]]) {
    if (is_mat(a)) return a.reduce((s, i) => Math.max(s, mat_max(i)), get_ij(a, 0, 0));
    else return Math.max(...a);
}

/**
 * Find the min in the matrix
 * @param {number[][]|number[]} a The matrix
 * @returns {any}
 */
export function mat_min(a = [[0]]) {
    if (is_mat(a)) return a.reduce((s, i) => Math.min(s, mat_min(i)), get_ij(a, 0, 0));
    else return Math.min(...a);
}

/**
 * Find the average in the matrix
 * @param {number[][]|number[]} a The matrix
 * @returns {any}
 */
export function mat_avg(a = [[0]]) {
    return mat_sum(a) / n_elem(a);
}

/**
 * Find the max in the matrix
 * @param {number[][]|number[]} a The matrix
 * @returns {any}
 */
export function mat_bound(a = [[0]]) {
    if (is_mat(a)) return a.reduce((s, i) => Math.max(s, mat_bound(i)), get_ij(a, 0, 0));
    else return Math.max(...a.map(ai => Math.abs(ai)));
}

/**
 * Find the max in the matrix upper triangular entries
 * @param {number[][]} a The matrix
 * @returns {any}
 */
export function mat_max_upper(a = [[0]]) {
    let a0 = get_ij(a, 0, 1);
    return a.reduce((s, ai, i) => Math.max(s, ai.reduce((t, aij, j) => (j > i ? Math.max(t, aij) : t), a0)), a0);
}

/**
 * Find the min in the matrix upper triangular entries
 * @param {number[][]} a The matrix
 * @returns {any}
 */
export function mat_min_upper(a = [[0]]) {
    let a0 = get_ij(a, 0, 1);
    return a.reduce((s, ai, i) => Math.min(s, ai.reduce((t, aij, j) => (j > i ? Math.min(t, aij) : t), a0)), a0);
}

/**
 * Transpose a matrix
 * @param {any} x The matrix (or vector)
 * @returns {any[][]}
 */
export function transpose(x = [[0]]) {
    if (is_mat(x)) {
        let t = x[0].map((_, i) => x.map((_, j) => x[j][i]));
        if (t.length == 1) return t[0];
        else return t;
    }
    else if (is_vec(x)) return x.map(xi => [xi]);
    else return [[x]];
}

/**
 * Find the trace of x
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function trace(x = [[0]]) {
    return x.reduce((s, xi, i) => s + (xi[i] || 0), 0);
}

/**
 * Check if an array is finite
 * @param {any} x The array
 * @returns 
 */
export function is_finite(x = [0]) {
    if (typeof x == "number") return isFinite(x);
    else if (is_vec(x)) return x.reduce((s, xi) => s && is_finite(xi), true);
}

/**
 * Flatten a matrix
 * @param {any[][]} x The matrix
 * @return {any[]}
 */
export function flatten(x = [[0]]) {
    let list = [];
    x.forEach(xi => list.push(...xi));
    return list;
}

/**
 * Identity matrix or e_i vector
 * @param {number} n Size
 * @param {number|number[]} i For e_i vector
 * @param {number} one One
 * @returns {any}
 */
export function eye(n = 0, i = -1, one = 1) {
    let mat;
    if (i == -1) {
        mat = rep(0, n, n);
        for (let i = 0; i < n; i++) mat[i][i] = one;
    }
    else {
        mat = rep(0, n);
        if (is_vec(i)) {
            for (let ii of i) {
                if (is_index(ii, mat)) mat[ii] = one;
            }
        }
        else if (is_index(i, mat)) mat[i] = one;
    }
    return mat;
}

// TODO implement this
export function inv(x = [[1]]) {
    return numeric.inv(x);
}

export function solve(x = [[1]], b = [1]) {
    return numeric.solve(x, b);
}

export function det(x = [[0]]) {
    return numeric.det(x);
}

// Solve -d b + 1/2 b' d0 b st a' b >= b0 
export function solveQP(d0, d, a, b0) {
    let sol = numeric.solveQP(d0, d, a, b0);
    console.log(sol.message);
    return sol.solution;
}

// Solve c x st a' x <= b
export function solveLP(c, a, b, ae, be) {
    let sol = (ae && be) ? numeric.solveLP(c, a, b, ae, be) : numeric.solveLP(c, a, b);
    console.log(sol.message);
    return sol.solution;
}
//#endregion

//#region Function operations
export function fun_to_str(compare = "<=", flip = false) {
    let com = str_to_fun(compare);
    if (com(1, 1) && com(1, 2)) return flip ? ">" : "\u2264";
    else if (com(1, 2)) return flip ? "\u2265" : "<";
    if (com(1, 1) && com(2, 1)) return flip ? "<" : "\u2265";
    else if (com(2, 1)) return flip ? "\u2264" : ">";
}

/**
 * Check if a export function is always non-negative
 * @param {function} f The export function
 * @param {number[]} x The list of points to check
 */
export function always_positive(f = y => y, x = [-2, -1, -0.5, 0, 0.5, 1, 2]) {
    return x.reduce((s, xi) => s && f(xi) >= 0, true);
}

/**
 * Check if a export function is always position
 * @param {function} f The export function
 * @param {number[]} x The list of points to check
 */
export function always_constant(f = y => y, x = [-2, -1, -0.5, 0, 0.5, 1, 2]) {
    let f0 = f(x[0]);
    return x.reduce((s, xi) => s && (f(xi) == f0), true);
}

/**
 * Check if two functions are equal
 * @param {function} f Function 1 
 * @param {function} g Function 2
 * @param {number[]} range Set of points to check
 * @returns 
 */
export function func_equal(f = x => x, g = x => x, range = [-2, -1, 0, 0.1, 0.2, 0.4, 1, 2, 4]) {
    let correct = range.reduce((s, i) => s + (close_to(f(i), g(i), 4) ? 1 : 0), 0);
    return correct == range.length;
}

/**
 * Return the function corresponding to the string
 * @param {string} s The string 
 * @returns {function}
 */
export function str_to_fun(s = "=") {
    if (typeof s == "function") return s;
    else if (typeof s == "number") return (() => s);
    else if (s == "=" || s == "==") return ((x, y) => x == y);
    else if (s == ">=") return ((x, y) => x >= y);
    else if (s == ">") return ((x, y) => x > y);
    else if (s == "<=") return ((x, y) => x <= y);
    else if (s == "<") return ((x, y) => x < y);
    else if (s == "!=" || s == "<>") return ((x, y) => x != y);
    else return (x => x);
}

/**
 * Get the export function with name
 * @param {string} name The name of the variable
 * @returns {any}
 */
export function get_func(name = "x") {
    return get_global("function", name);
}

/**
 * Set the   export function with name to f
 * @param {string} name The name of the variable
 * @param {function} f The name of the   function
 * @returns {any}
 */
export function set_func(name = "x", f = function () { }) {
    set_global("function", name, f);
}

/**
 * Get parameters (value, type = string | number | boolean, name) or value, name or name = value
 * @param {string|string[]|string[][]} param The params 
 * @param {object} def Default
 * @param {boolean} field Whether to force field name
 * @param {string} comma Comma 
 * @returns 
 */
export function get_params(param = [], def = {}, field = false, comma = ",", equal = "=", count = 3) {
    if (is_mat(param)) {
        let object = {};
        if (count == 3) {
            for (let pi of param) {
                if (starts_with(pi[1], "str")) object[pi[2]] = get_str(pi[0], def[pi[2]] || "", field);
                else if (starts_with(pi[1], "num")) object[pi[2]] = get_num(pi[0], def[pi[2]] || 0, false, field);
                else if (starts_with(pi[1], "boo")) object[pi[2]] = get_boo(pi[0], def[pi[2]] || false, field);
                else object[pi[2]] = get_str(pi[0], def[pi[2]] || "", field);
            }
        }
        else if (count == 2) {
            for (let pi of param) object[pi[0]] = get_str(pi[1], def[pi[0]] || "", field);
        }
        else {
            let temp = [];
            for (let pi of param) {
                temp = pi[0].split(equal);
                object[temp[0]] = get_str(temp[1], def[temp[0]] || "", field);
            }
        }
        return object;
    }
    else if (is_vec(param)) return get_params(reshape(param, -1, count), def, field);
    else return get_params(param.split(comma), def, field);
}

/**
 * Read one parameter {a = 0, b = "c,d", e = false}
 * @param {string} text The list of parameters
 * @param {string} param The parameter names
 * @param {string|number|boolean} def Default
 * @param {string} sep Text separator
 * @param {string} div Parameter separator
 * @param {string|string[]} equal Equal sign
 * @param {string} left Left quote
 * @param {string} right Right quote
 * @param {string|string[]} trm Initial trim
 * @returns {any}
 */
export function read_param(text = "", param = "", def = "", sep = ",", div = ",", equal = ["=", " ", ":"], left = "\"", right = "\"", trm = ["{", "}", "[", "]", ",", ";"]) {
    let list = split(trim(text, trm), sep, left, right, " ");
    let choice = split(param, div, "", "", " ");
    let items = [];
    for (let item of list) {
        items = split(item, equal, left, right, " ");
        if (items.length > 1 && str_equal(items[0], choice)) return get_value(trim(items.slice(1).join(""), [left, right]), def);
    }
    return def;
}
//#endregion

//#region Linear Algebra
let numeric;

/**
 * Find the eigenvalue and eigenvector
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function eig(x = [[0]]) {
    let ei = numeric.eig(x);
    return { value: ei.lambda.x, vector: ei.E.x };
}

/**
 * Find the singular value decomposition
 * @param {number[][]} x The matrix
 * @returns {any}
 */
export function svd(x = [[0]]) {
    return numeric.svd(x);
}

export function svd_two(x = [[1, 0], [0, 1]]) {
    let a = x[0][0];
    let b = x[0][1];
    let c = x[1][0];
    let d = x[1][1];
    let a2 = a * a;
    let b2 = b * b;
    let c2 = c * c;
    let d2 = d * d;
    let tht = 0.5 * Math.atan2(2 * a * c + 2 * b * d, a2 + b2 - c2 - d2);
    let u = [[Math.cos(tht), -Math.sin(tht)], [Math.sin(tht), Math.cos(tht)]];
    let s1 = a2 + b2 + c2 + d2;
    let s2 = Math.sqrt((a2 + b2 - c2 - d2) ** 2 + 4 * (a * c + b * d) ** 2);
    let sg1 = Math.sqrt((s1 + s2) / 2);
    let sg2 = Math.sqrt((s1 - s2) / 2);
    let sig = [[sg1, 0], [0, sg2]];
    let phi = 0.5 * Math.atan2(2 * a * b + 2 * c * d, a2 - b2 + c2 - d2);
    let cp = Math.cos(phi);
    let sp = Math.sin(phi);
    let ct = Math.cos(tht);
    let st = Math.sin(tht);
    let s11 = (a * ct + c * st) * cp + (b * ct + d * st) * sp;
    let s22 = (a * st - c * ct) * sp + (-b * st + d * ct) * cp;
    let as1 = s11 == 0 ? 0 : s11 / Math.abs(s11);
    let as2 = s22 == 0 ? 0 : s22 / Math.abs(s22);
    let v = [[as1 * Math.cos(phi), -as2 * Math.sin(phi)], [as1 * Math.sin(phi), as2 * Math.cos(phi)]];
    return [u, sig, v];
}

export function find_eig_value(a = [[0]], b = [0], unit = true) {
    let v = b;
    if (!unit) v = unit_vec(b);
    let ab = mat_dot_vec_col(a, v);
    return mat_dot_vec_col(ab, v);
}

export function singular_values(x = [[0]], value = true, vector = false, largest = false) {
    if (largest) {
        let v = rep(1, x[0].length);
        let ev = find_eig_value(x, v, false);
        let av, v_new, ev_new;
        let err = 1;
        let i = 0;
        while (err > 0.01 && i < 100) {
            av = mat_dot_vec_row(x, v);
            v_new = unit_vec(av);
            ev_new = find_eig_value(x, av, true);
            err = Math.abs(ev - ev_new);
            v = v_new;
            ev = ev_new;
            i++;
        }
        if (value && !vector) return ev;
        else if (vector && !value) return v;
        else return ({ value: ev, vector: v });
    }
    else {
        let a = x;
        let n = x.length;
        let list = [];
        let eig = singular_values(x, true, true, true);
        list.push(eig);
        for (let i = 1; i < n; i++) {
            a = mat_add(a, mat_mul(out_dot(eig.vector, eig.vector)));
        }
    }
}

/**
 * Covariance matrix
 * @param {number[][]} x The data
 * @returns {any}
 */
export function pca(x = [[0]]) {
    let e = eig(cov(x));
    return e.vector;
}

export function sum_norm(x = [[0]], y = [[0]], l = 2) {
    if (x.length != y.length) return 0;
    return x.reduce((s, xi, i) => s + dist(xi, y[i], l), 0);
}

/**
 * Find pairwise distance between data
 * @param {number[][]} x The data matrix
 * @param {number} l The l-norm
 * @returns {any}
 */
export function pair_dist(x = [[0]], l = 2) {
    let n = x.length;
    let d = rep(0, n, n);
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            d[i][j] = dist(x[i], x[j], l);
            d[j][i] = d[i][j];
        }
    }
    return d;
}

/**
 * Find pairwise distance between two datasets
 * @param {number[][]|number[]} x The data matrix
 * @param {number[][]|number[]} y The data matrix
 * @param {number} l The l-norm
 * @returns {any}
 */
export function double_pair_dist(x = [], y = [], l = 2) {
    let nx = x.length;
    let ny = y.length;
    let d = rep(0, nx, ny);
    for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
            d[i][j] = dist(x[i], y[j], l);
        }
    }
    return d;
}

/**
 * The L-norm between two vectors
 * @param {number[]|number} x The first vector
 * @param {number[]|number} y The second vector
 * @param {number} l The power
 * @returns {any}
 */
export function dist(x = [0], y = [0], l = 2) {
    if (l == Number.POSITIVE_INFINITY) return dist_sq(x, y, l);
    else return dist_sq(x, y, l) ** (1 / l);
}

/**
 * The L-norm to the power L between two vectors
 * @param {number[]|number} x The first vector
 * @param {number[]|number} y The second vector
 * @param {number} l The power
 * @returns {any}
 */
export function dist_sq(x = [0], y = [0], l = 2) {
    return norm_sq(vec_add(x, y, 1, -1), l);
}

/**
 * The L-norm to the power L
 * @param {number[]} x The vector
 * @param {number} l The power
 * @returns {any}
 */
export function norm_sq(x = [0], l = 2) {
    if (l <= 0) return x.reduce((s, i) => (i == 0) ? s : s + 1, 0);
    else if (l == Number.POSITIVE_INFINITY) return Math.max(...x);
    else return x.reduce((s, i) => s + Math.abs(i) ** l, 0);
}

/**
 * The L-norm
 * @param {number[]} x The vector
 * @param {number} l The power
 * @returns {any}
 */
export function norm(x = [0], l = 2) {
    if (l <= 0) return norm_sq(x, l);
    else if (l == Number.POSITIVE_INFINITY) return Math.max(...x);
    else return norm_sq(x, l) ** (1 / l);
}

/**
 * Unit vector, normalize
 * @param {number[]} x The vector
 * @param {number} unit The length 
 * @returns {number[]}
 */
export function unit_vec(x = [0], unit = 1) {
    let n = norm(x);
    if (n == 0) return rand_dir(x.length, unit);
    else return vec_mul(x, unit / norm(x));
}

/**
 * Reflect x on normal n
 * @param {*} x 
 * @param {*} n 
 */
export function reflect(x = [0, 0], n = [0, 0]) {
    let u = unit_vec(n);
    return vec_add(x, u, 1, -2 * dot(x, u));
}

/**
 * Find single or complete linkage distances
 * @param {number[][]|number[]} c1 Cluster 1
 * @param {number[][]|number[]} c2 Cluster 2
 * @param {number} l The power
 * @param {string} link Single or Double
 * @returns 
 */
export function cluster_dist(c1 = [], c2 = [], l = 2, link = "single") {
    let pair = double_pair_dist(c1, c2, l);
    return link == "single" ? mat_min(pair) : (link == "complete" ? mat_max(pair) : mat_avg(pair));
}
//#endregion

//#region Number Theory
/**
 * Create the power set, set of all subsets
 * @param {any[]} a Set
 * @returns {any[][]}
 */
export function power_set(a = []) {
    let s = [];
    s.push([]);
    for (let ai of a) {
        for (let i in s) s.push([...s[i], ai]);
    }
    return s;
}

/**
 * Create the list of binary indices (1, 0, 0), (0, 1, 0) ... (1, 1, 1)
 * @param {number} n Size
 * @returns {number[][]}
 */
export function power_set_index(n = 1) {
    let t = 2 ** n;
    let s = [];
    let si = [];
    let ii = 0;
    for (let i = 0; i < t; i++) {
        si = zeros(n);
        ii = i;
        for (let j = 0; j < n; j++) {
            if (ii == 0) break;
            else {
                si[j] = ii % 2;
                ii = Math.floor(ii / 2);
            }
        }
        s.push(si);
    }
    return s;
}

/**
 * Fix the rounding error for a vector
 * @param {number[]} v The vector 
 * @param {number} total The sum 
 * @param {number} sig The significant digits 
 * @returns {number[]}
 */
export function fix_round(v = [0], total = 1, sig = 2) {
    let t = round(v, sig);
    let s = vec_sum(t);
    if (s > total) {
        let i = arg_max(t);
        t[i] -= (s - total);
        t[i] = round(t[i], sig);
    }
    else if (s < total) {
        let i = arg_min(t);
        t[i] += (total - s);
        t[i] = round(t[i], sig);
    }
    return t;
}

/**
 * Modulo with negative numbers handled correctly
 * @param {number} x The number 
 * @param {number} b The mod
 * @returns {number}
 */
export function mod(x = 1, b = 1) {
    let m = Math.abs(b);
    if (m == 0) return 0;
    else return ((Math.floor(x) % m) + m) % m;
}

/**
 * Check whether a and b are close
 * @param {number} a The comparing
 * @param {number} b The compared
 * @param {number} d The number of significant digits, def = 2
 * @returns {any}
 */
export function close_to(a = 0, b = 1, d = 4) {
    return (Math.abs(a - b) < 0.1 ** d);
}

/**
 * Check whether a and b are close
 * @param {number} a The comparing
 * @param {number} b The compared
 * @returns {any}
 */
export function close_to_ans(a = 0, b = 1, d = -1) {
    let sig = d >= 0 ? d : Math.max(Math.min(get_decimal(String(b)), 4), 2);
    return close_to(a, b, sig);
}

/**
 * Greatest Common Divisor
 * @param {number} a A 
 * @param {number} b B
 * @param {boolean} fast Assume positive integer
 * @returns {number}
 */
export function gcd(a = 1, b = 1, fast = false) {
    if (fast) return b ? gcd(b, a % b, true) : a;
    else return gcd(Math.floor(Math.abs(a)), Math.floor(Math.abs(b)), true);
}

/**
 * Convert sqrt(n) to a sqrt(b)
 * @param {number} num The number 
 * @returns {number[]}
 */
export function factor_sqrt(num = 1) {
    let a = 1;
    let b = num;
    for (let i = 2; i * i <= num; i++) {
        let r = num / i / i;
        if (Number.isInteger(r)) {
            a = i;
            b = r;
        }
    }
    return [a, b];
}

/**
 * Reduce the fraction
 * @param {number} a Numerator
 * @param {number} b Denominator
 * @returns {number[]}
 */
export function factor_frac(a = 1, b = 1) {
    if (a == 0) return [0, 1];
    if (b == 0) return [1, 1];
    let sign = (a * b >= 0 ? 1 : -1);
    let g = gcd(a, b);
    return [sign * Math.abs(a / g), Math.abs(b / g)];
}

/**
 * Gram Sch mid t process for V
 * @param {number[][]} v Original matrix
 * @param {boolean} row Whether V has orthogonal rows or columns
 * @param {boolean} normal Whether to normalize
 */
export function gram_sch_mid_t(v = [[0]], row = false, normal = true) {
    let vt = row ? v : transpose(v);
    let vi = [];
    for (let i = 1; i < vt.length; i++) {
        vi = vt[i];
        for (let j = 0; j < i; j++) vt[i] = vec_add(vt[i], vt[j], 1, -vec_dot(vt[j], vt[i]) / vec_dot(vt[j], vt[j]));
    }
    if (normal) {
        for (let i = 0; i < vt.length; i++) vt[i] = unit_vec(vt[i]);
    }
    return row ? vt : transpose(vt);
}


//#endregion

//#region Graph Theory
export function complete_binary_tree_mat(n = 2, b = 2) {
    let parent = 0;
    for (let i = 0; i < n; i++) parent += b ** i;
    let size = parent + b ** n;
    let mat = rep(0, size, size);
    for (let i = 0; i < parent; i++) {
        for (let j = 0; j < b; j++) mat[i][b * i + j + 1] = 1;
    }
    return mat;
}

export function complete_tree_mat(b = [2, 2]) {
    let size = 1 + b[0] + b[0] * b[1];
    let mat = rep(0, size, size);
    for (let i = 0; i < b[0]; i++) {
        mat[0][1 + i] = 1;
        for (let j = 0; j < b[1]; j++) mat[1 + i][1 + b[0] + i * b[1] + j] = 1;
    }
    return mat;
}

export function vec_to_bt(list = [], value = [], b = 4) {
    if (list.length == 0) return {};
    let root = { key: [list[0]], value: [value[0]] };
    for (let i = 1; i < list.length; i++) insert_bt(root, list[i], value[i], b);
    return root;
}

export function build_bt(list = [], value = []) {
    let n = list.length;
    if (n) {
        let q = [];
        for (let i = 0; i < n; i++) {
            let k = list.splice(0, 1)[0];
            let v = value.splice(0, k.length);
            q.push({ key: k, value: v });
        }
        let root = null;
        while (q.length) {
            let p = q.splice(0, 1)[0];
            if (!root) root = p;
            let m = p.key.length + 1;
            p.children = [];
            for (let i = 0; i < q.length; i++) {
                if (!q[i].parent && p.children.length < m) {
                    q[i].parent = p;
                    p.children.push(q[i]);
                }
            }
            if (!p.children.length) p.children = null;
        }
        return root;
    }
    else return null;
}

export function insert_bt_node(tree = {}, key = 0, value = "", left, right) {
    for (let i = 0; i < tree.key.length; i++) {
        if (key < tree.key[i]) {
            tree.key.splice(i, 0, key);
            tree.value.splice(i, 0, value);
            if (left && right) {
                tree.children[i] = left;
                tree.children.splice(i + 1, 0, right);
                left.parent = tree;
                right.parent = tree;
            }
            break;
        }
        if (i == tree.key.length - 1) {
            tree.key.push(key);
            tree.value.push(value);
            if (left && right) {
                tree.children[tree.children.length - 1] = left;
                tree.children.push(right);
                left.parent = tree;
                right.parent = tree;
            }
            break;
        }
    }
}

export function split_bt(tree = {}) {
    let n = tree.key.length;
    let m = Math.floor(n / 2);
    let left = { key: tree.key.slice(0, m), value: tree.value.slice(0, m), parent: tree, children: tree.children ? tree.children.slice(0, m + 1) : null };
    let right = { key: tree.key.slice(m + 1), value: tree.value.slice(m + 1), parent: tree, children: tree.children ? tree.children.slice(m + 1) : null };
    if (left.children) {
        for (let child of left.children) child.parent = left;
    }
    if (right.children) {
        for (let child of right.children) child.parent = right;
    }
    if (tree.parent) {
        insert_bt_node(tree.parent, tree.key[m], tree.value[m], left, right);
        return tree.parent;
    }
    else {
        tree.key = [tree.key[m]];
        tree.value = [tree.value[m]];
        tree.children = [left, right];
        left.parent = tree;
        right.parent = tree;
        return tree;
    }
}

export function insert_bt(tree = {}, key = 0, value = "", b = 4) {
    let sp = false;
    if (tree.key.length >= b - 1) {
        tree = split_bt(tree);
        sp = true;
    }
    if (!sp && (!tree.children || !tree.children.length)) insert_bt_node(tree, key, value);
    else {
        let i = 0;
        while (i < tree.key.length && key > tree.key[i]) i++;
        insert_bt(tree.children[i], key, value, b);
    }
}

export function count_bt(tree = {}) {
    return 1 + (tree.children ? tree.children.reduce((sum, child) => sum + count_bt(child), 0) : 0);
}

export function mark_bt(tree = {}, mark = [0]) {
    tree.index = mark[0];
    mark[0]++;
    for (let child of (tree.children || [])) mark_bt(child, mark);
}

export function bt_to_mat(tree = {}, nodes = [], edges = [], start = true) {
    if (nodes.length == 0 || edges.length == 0) {
        let n = count_bt(tree);
        return bt_to_mat(tree, nodes.length ? nodes : rep({}, n), edges.length ? edges : rep(0, n, n), true);
    }
    if (start) mark_bt(tree);
    nodes[tree.index] = tree;
    for (let child of (tree.children || [])) {
        edges[tree.index][child.index] = 1;
        bt_to_mat(child, nodes, edges, false);
    }
    return edges;
}

export function bt_to_tree(tree = {}) {
    let n = count_bt(tree);
    let nodes = rep({}, n);
    let edges = rep(0, n, n);
    let mat = bt_to_mat(tree, nodes, edges);
    let obj = mat_to_tree(mat, 0, nodes.map(ni => (ni.key || []).join(",")));
    for (let i = 0; i < n; i++) obj[i].node = nodes[i];
    return obj;
}

export function bst_balanced(list = [], nl = []) {
    if (list.length > 0) {
        let mid = Math.floor(list.length / 2);
        nl.push(list[mid]);
        bst_balanced(list.slice(0, mid), nl);
        bst_balanced(list.slice(mid + 1), nl);
    }
    return nl;
}

export function search_bst(tree = {}, key = 0) {
    if (key < tree.key && tree.left) return search_bst(tree.left, key);
    else if (key > tree.key && tree.right) return search_bst(tree.right, key);
    else return tree;
}

export function rotate_bst(tree = {}, dir = -1) {
    let g = tree.parent;
    let out = tree;
    if (dir < 0) {
        let p = tree;
        let q = tree.right;
        if (q) {
            if (g) {
                if (g.right && g.right == p) g.right = q;
                else g.left = q;
                q.parent = g;
                out = g;
            }
            else {
                q.parent = null;
                out = q;
            }
            p.right = q.left;
            if (q.left) q.left.parent = p;
            q.left = p;
            p.parent = q;
        }
    }
    else {
        let q = tree;
        let p = tree.left;
        if (p) {
            if (g) {
                if (g.left && g.left == q) g.left = p;
                else g.right = p;
                p.parent = g;
                out = g;
            }
            else {
                p.parent = null;
                out = p;
            }
            q.left = p.right;
            if (p.right) p.right.parent = q;
            p.right = q;
            q.parent = p;
        }
    }
    while (out.parent) out = out.parent;
    return out;
}

export function insert_bst(tree = {}, key = 0, value = "") {
    if (key < tree.key) {
        if (tree.left) insert_bst(tree.left, key, value);
        else tree.left = { key: key, value: value, parent: tree, left: null, right: null };
    }
    else if (key > tree.key) {
        if (tree.right) insert_bst(tree.right, key, value);
        else tree.right = { key: key, value: value, parent: tree, left: null, right: null };
    }
    return tree;
}

export function copy_bst(from = {}, too = {}) {
    too.key = from.key;
    too.value = from.value;
    too.color = from.color;
    too.counter = from.counter;
    too.double = from.double;
}

export function delete_bst(tree = {}, key = 0, right = true) {
    let node = search_bst(tree, key);
    if (node.key != key) return tree;
    else {
        if (node.left && node.right) {
            let p = node;
            if (right) {
                let q = node.right;
                while (q.left) q = q.left;
                copy_bst(q, p);
                if (q.right) {
                    if (q.parent.left && q.parent.left == q) q.parent.left =
                        q.right;
                    else q.parent.right = q.right;
                    q.right.parent = q.parent;
                }
                else {
                    if (q.parent.left && q.parent.left == q) q.parent.left = null;
                    else q.parent.right = null;
                }
            }
            else {
                let q = node.left;
                while (q.right) q = q.right;
                copy_bst(q, p);
                if (q.left) {
                    if (q.parent.left && q.parent.left == q) q.parent.left =
                        q.left;
                    else q.parent.right = q.left;
                    q.left.parent = q.parent;
                }
                else {
                    if (q.parent.left && q.parent.left == q) q.parent.left = null;
                    else q.parent.right = null;
                }
            }
        }
        else if (node.left || node.right) {
            let child = node.left ? node.left : node.right;
            if (node.parent) {
                if (node.parent.left && node.parent.left == node) node.parent.left = child;
                else node.parent.right = child;
                child.parent = node.parent;
            }
            else {
                child.parent = null;
            }
        }
        else {
            if (node.parent) {
                if (node.parent.left && node.parent.left == node) node.parent.left = null;
                else node.parent.right = null;
            }
        }
        while (tree.parent) tree = tree.parent;
        return tree;
    }
}

export function vec_to_bst(list = [], value = []) {
    if (list.length == 0) return {};
    let root = { key: list[0], value: value[0] };
    for (let i = 1; i < list.length; i++) insert_bst(root, list[i], value[i])
    return root;
}

export function remove_null_bst(tree = {}) {
    if (tree.left && tree.left.key == null) tree.left = null;
    else if (tree.left) remove_null_bst(tree.left);
    if (tree.right && tree.right.key == null) tree.right = null;
    else if (tree.right) remove_null_bst(tree.right);
    return tree;
}

export function add_null_bst(tree = {}) {
    if (!tree.left) tree.left = { key: null, value: "null", parent: tree };
    else add_null_bst(tree.left);
    if (!tree.right) tree.right = { key: null, value: "null", parent: tree };
    else add_null_bst(tree.right);
    return tree;
}

export function count_bst(tree = {}) {
    return 1 + (tree.left ? count_bst(tree.left) : 0) + (tree.right ? count_bst(tree.right) : 0);
}

export function height_bst(tree = {}) {
    if (!tree.left && !tree.right) return 1;
    let hl = tree.left ? height_bst(tree.left) : 0;
    let hr = tree.right ? height_bst(tree.right) : 0;
    return 1 + Math.max(hl, hr);
}

export function mark_bst(tree = {}, mark = [0]) {
    tree.index = mark[0];
    mark[0]++;
    if (tree.left) mark_bst(tree.left, mark);
    if (tree.right) mark_bst(tree.right, mark);
}

export function bst_to_mat(tree = {}, nodes = [], edges = [], start = true) {
    if (nodes.length == 0 || edges.length == 0) {
        let n = count_bst(tree);
        return bst_to_mat(tree, nodes.length ? nodes : rep({}, n), edges.length ? edges : rep(0, n, n), true);
    }
    if (start) mark_bst(tree);
    nodes[tree.index] = tree;
    if (tree.left) {
        edges[tree.index][tree.left.index] = 1;
        bst_to_mat(tree.left, nodes, edges, false);
    }
    if (tree.right) {
        edges[tree.index][tree.right.index] = 2;
        bst_to_mat(tree.right, nodes, edges, false);
    }
    return edges;
}

export function bst_to_tree(tree = {}) {
    let n = count_bst(tree);
    let nodes = rep({}, n);
    let edges = rep(0, n, n);
    let mat = bst_to_mat(tree, nodes, edges);
    let obj = mat_to_tree(mat, 0, nodes.map(ni => ni.value ? ni.value + "_" + (ni.key == null ? "" : ni.key) : (ni.key || "0")), [], true);
    for (let i = 0; i < n; i++) {
        obj[i].node = nodes[i];
        obj[i].c0 = nodes[i].color || "black";
        obj[i].counter = nodes[i].counter || 0;
        obj[i].accept = nodes[i].double || false;
    }
    return obj;
}

export function insert_trie(tree = {}, key = "", value = "") {
    if (key.length == 1) {
        tree.children[key] = { children: {}, value: value };
    }
    else {
        let first = key.charAt(0);
        if (!tree.children[first]) tree.children[first] = { children: [] };
        insert_trie(tree.children[first], key.substring(1), value);
    }
}

export function count_trie(tree = {}) {
    let ct = 0;
    for (let c in tree.children) ct += count_trie(tree.children[c]);
    return 1 + ct;
}

export function mark_trie(tree = {}, mark = [0]) {
    tree.index = mark[0];
    mark[0]++;
    for (let c in tree.children) mark_trie(tree.children[c], mark);
}

export function trie_to_mat(tree = {}, nodes = [], edges = [], start = true) {
    if (nodes.length == 0 || edges.length == 0) {
        let n = count_trie(tree);
        return trie_to_mat(tree, nodes.length ? nodes : rep({}, n), edges.length ? edges : rep("", n, n), true);
    }
    if (start) mark_trie(tree);
    nodes[tree.index] = tree;
    for (let c in tree.children) {
        edges[tree.index][tree.children[c].index] = c;
        trie_to_mat(tree.children[c], nodes, edges, false);
    }
    return edges;
}

export function trie_to_tree(tree = {}) {
    let n = count_trie(tree);
    let nodes = rep({}, n);
    let edges = rep("", n, n);
    let mat = trie_to_mat(tree, nodes, edges);
    let obj = mat_to_tree(mat.map(mi => mi.map(mij => mij == "" ? 0 : 1)), 0, nodes.map(ni => ni.value ? ni.value : "-"), mat);
    for (let i = 0; i < n; i++) {
        obj[i].node = nodes[i];
        obj[i].c0 = nodes[i].color || obj[i].c0 || "black";
    }
    return obj;
}

export function vec_to_trie(list = [], value = []) {
    let tree = { children: {} };
    for (let i = 0; i < list.length; i++) insert_trie(tree, list[i], value[i]);
    return tree;
}

/**
 * Check if child is a children of parent
 * @param {number} child The child
 * @param {number} parent The parent
 * @param {number[][]} tree The tree 
 * @returns 
 */
export function is_parent(child, parent, tree) {
    for (let i = 0; i < tree.length; i++) {
        if (tree[i][child]) {
            if (i == parent) return true;
            else return is_parent(i, parent, tree);
        }
    }
    return false;
}

/**
 * Compute the depth of the node
 * @param {number} node The node
 * @param {number[][]} tree The tree
 * @param {number} root The root
 * @returns 
 */
export function depth_tree(node, tree, root = 0, current = 0) {
    if (node == root) return current;
    if (current >= tree.length) return -1;
    let d = tree.length;
    for (let i in tree[root]) {
        if (tree[root][i]) {
            let c = depth_tree(node, tree, Number(i), current + 1);
            if (c >= 0) d = Math.min(c, d);
        }
    }
    if (d == tree.length) return -1;
    else return d;
}

/**
 * Find the root starting from leaf in the graph g
 * @param {number[][]} g The graph
 * @param {number} leaf The current node
 * @param {number[]} traversed Traversed nodes
 * @returns {any}
 */
export function find_root(g = [[0]], leaf = 0, traversed = rep(0, g.length)) {
    let n = g.length;
    traversed[leaf] = 1;
    for (let i = 0; i < n; i++) {
        if (g[i][leaf] > 0 && !traversed[i]) {
            return find_root(g, i, traversed);
        }
    }
    return leaf;
}

/**
 * Redirect the edges so that parents point to children
 * @param {number[][]} g The graph
 * @param {number} root The root
 * @param {number[]} traversed List of traversed nodes
 * @returns {any}
 */
export function reorder_tree(g = [[0]], root = 0, traversed = rep(0, g.length), clean_up = true) {
    if (traversed[root] == 0) {
        traversed[root] = 1;
        let n = g.length;
        for (let i = 0; i < n; i++) {
            if (!traversed[i]) {
                if (g[i][root] > 0) {
                    g[root][i] = Math.max(g[i][root], g[root][i]);
                    g[i][root] = 0;
                }
                if (g[root][i] > 0) reorder_tree(g, i, traversed, false);
            }
        }
    }
    if (clean_up) {
        let n = g.length;
        for (let i = 0; i < n; i++) {
            if (!traversed[i]) {
                for (let j = 0; j < n; j++) {
                    g[i][j] = 0;
                    g[j][i] = 0;
                }
            }
        }
    }
}

export function count_d_tree(tree = {}, branch = true, leave = true, depth = -1) {
    let n = 0;
    let has = false;
    if (depth == 0) return 0;
    if (tree.left) {
        has = true;
        n += count_d_tree(tree.left, branch, leave, depth - 1);
    }
    if (tree.right) {
        has = true;
        n += count_d_tree(tree.right, branch, leave, depth - 1);
    }
    if (tree.children) {
        has = true;
        for (let c of tree.children) n += count_d_tree(c, branch, leave, depth - 1);
    }
    if (has) n += (branch ? 1 : 0);
    else n += (leave ? 1 : 0);
    return n;
}



export function d_tree_to_tree(tree = {}, depth = -1, root = 0, graph = [], nodes = [], edges = []) {
    if (!graph.length) {
        let n = count_d_tree(tree, true, true, depth);
        graph = rep(0, n, n);
        nodes = rep("", n);
        edges = rep("", n, n);
    }
    let cur = root;
    if (depth != 0) {
        if (tree.name) nodes[cur] = tree.name;
        else if (tree.variable || tree.variable == 0) nodes[cur] = "x_" + tree.variable;
        else if (tree.label || tree.label == 0) nodes[cur] = "c_" + tree.label;
        if (tree.left) {
            cur++;
            graph[root][cur] = 1;
            if (tree.threshold || tree.threshold == 0) edges[root][cur] = fun_to_str(tree.compare || "<=") + " " + round(tree.threshold, 2);
            let sub = d_tree_to_tree(tree.left, depth - 1, cur, graph, nodes, edges);
            cur = sub.n;
        }
        if (tree.right) {
            cur++;
            graph[root][cur] = 1;
            if (tree.threshold || tree.threshold == 0) edges[root][cur] = fun_to_str(tree.compare || ">", true) + " " + round(tree.threshold, 2);
            let sub = d_tree_to_tree(tree.right, depth - 1, cur, graph, nodes, edges);
            cur = sub.n;
        }
        if (tree.children) {
            for (let c of tree.children) {
                cur++;
                graph[root][cur] = 1;
                edges[root][cur] = String(c);
                let sub = d_tree_to_tree(c, depth - 1, cur, graph, nodes, edges);
                cur = sub.n;
            }
        }
    }
    return { mat: graph, nodes: nodes, edges: edges, n: cur };
}

/**
 * Compare strings
 * @param {string} a Shorter string
 * @param {string} b Longer string
 */
export function edit_graph(a = "", b = "") {
    let m = a.length;
    let n = b.length;
    if (n < m) return edit_graph(b, a);
    let delta = n - m;
    let fp = rep(-1, m + n + 3);
    let p = -1;
    let snake = function (k = 0, z = 0) {
        let y = z;
        let x = y - k;
        while (x < m && y < n && a[x] == b[y]) {
            x++;
            y++;
        }
        return y;
    };
    while (fp[delta + m + 1] != n) {
        p = p + 1;
        for (let k = -p; k < delta; k++) fp[k + m + 1] = snake(k, Math.max(fp[k - 1 + m + 1] + 1, fp[k + 1 + m + 1]));
        for (let k = delta + p; k > delta; k--) fp[k + m + 1] = snake(k, Math.max(fp[k - 1 + m + 1] + 1, fp[k + 1 + m + 1]));
        fp[delta + m + 1] = snake(delta, Math.max(fp[delta - 1 + m + 1] + 1, fp[delta + 1 + m + 1]));
    }
    return fp;
}

/**
 * The helper   export function to find the ordering of a (spanning) tree
 * @param {number[][]} graph The graph
 * @param {number} root The root
 * @param {number} b The branch factor (-1 means not alligned)
 * @param {number} level The current level
 * @param {number[][]} counts The current count (level, count)
 * @param {number[]} levels The current number of nodes in each level
 * @param {boolean[]} traversed The nodes already counted
 * @returns {any}
 */
export function get_counts(graph = [[0]], root = 0, b = -1, counts = rep(-1, graph.length, 2), levels = rep(0, graph.length), level = 0, traversed = rep(0, graph.length)) {
    if (level <= 0) {
        for (let i = 0; i < graph.length; i++) {
            counts[i][0] = -1;
            levels[i] = 0;
        }
        counts[root][0] = 0;
        counts[root][1] = 0;
        levels[level] = 1;
        get_counts(graph, root, b, counts, levels, 1, traversed);
    }
    else {
        let cp = Math.max(counts[root][1] - 1, 0);
        for (let c = 0; c < graph[root].length; c++) {
            if (graph[root][c] > 0 && !traversed[c]) {
                traversed[c] = true;
                if (b > 0) {
                    counts[c][0] = level;
                    counts[c][1] = cp * b + graph[root][c];
                    levels[level] = 2 ** level + 2;
                }
                else {
                    counts[c][0] = level;
                    counts[c][1] = levels[level];
                    levels[level]++;
                }
                get_counts(graph, c, b, counts, levels, level + 1, traversed);
            }
        }
    }
}

/**
 * The helper   export function to find the ordering of a (spanning) tree
 * @param {number[][]} graph The graph
 * @param {number} root The root
 * @param {boolean[]} traversed The nodes already counted
 * @returns {any}
 */
export function max_depth(graph = [[0]], root = 0, traversed = rep(0, graph.length)) {
    let max = 0;
    for (let c = 0; c < graph[root].length; c++) {
        if (graph[root][c] > 0 && !traversed[c]) {
            traversed[c] = true;
            max = Math.max(max, max_depth(graph, c, traversed) + 1);
        }
    }
    return max;
}

export function graph_color_loss(graph = [[]]) {
    let same = 0;
    for (let i = 0; i < graph.length; i++) {
        for (let j = 0; j < graph[i].length; j++) {
            if (i > 0 && graph[i][j] == graph[i - 1][j]) same++;
            if (j > 0 && graph[i][j] == graph[i][j - 1]) same++;
        }
    }
    return same;
}

/**
 * Reorder the graph according to the new names
 * @param {number[][]} graph The graph
 * @param {any[]} old_name Original node names
 * @param {any[]} new_name New node names
 * @returns {any}
 */
export function reorder_graph(graph = [[0]], old_name = [""], new_name = [""]) {
    if (old_name.length != graph.length || new_name.length != graph.length) return graph;
    let ind = map_index(old_name, new_name, false);
    return graph.map((r, i) => r.map((_, j) => graph[ind[i]][ind[j]]));
}
//#endregion

//#region Optimization
export function f_min(fun, df, init = [0]) {
    let z = [];
    let cb = function (i, x, f, g, H) { z.push({ i: i, x: x, f: f, g: g, H: H }); };
    let out = numeric.uncmin(fun, init, 1e-10, df, 100, cb);
    console.log(z);
    console.log(out);
    return out.solution;
}

export function f_rose(x = [0]) {
    return x.reduce((s, xi, i) => i == x.length - 1 ? s : (s + 100 * (x[i + 1] - xi * xi) * (x[i + 1] - xi * xi) + (1 - xi) * (1 - xi)), 0);
}

export function df_rose(x = [0]) {
    let g = rep(0, x.length);
    for (let i = 0; i < x.length - 1; i++) g[i] -= 400 * (x[i + 1] - x[i] * x[i]) * x[i] + 2 * (1 - x[i]);
    for (let i = 1; i < x.length; i++) g[i] += 200 * (x[i] - x[i - 1] * x[i - 1]);
    return g;
}

export function f_poly(x = 0, c = [0], decr = true) {
    let deg = c.length;
    if (decr) return c.reduce((s, ci, i) => s + ci * Math.pow(x, deg - 1 - i), 0);
    else c.reduce((s, ci, i) => s + ci * Math.pow(x, i), 0);
}

export function df_poly(x = 0, c = [0], decr = true) {
    let deg = c.length;
    if (decr) return c.reduce((s, ci, i) => s + ci * (deg - 1 - i) * Math.pow(x, deg - 2 - i), 0);
    else c.reduce((s, ci, i) => s + ci * i * Math.pow(x, i), 0);
}

export function f_spline(x = 0, c = [[0]], t = [0], decr = true, center = false) {
    let ind = where_between(x, t);
    let xp = center ? x - t[ind] : x;
    return f_poly(xp, c[clamp(ind, 0, t.length - 1)], decr);
}

export function df_spline(x = 0, c = [[0]], t = [0], decr = true, center = false) {
    let ind = where_between(x, t);
    let xp = center ? x - t[ind] : x;
    return df_poly(xp, c[clamp(ind, 1, t.length - 1) - 1], decr);
}

export function f_sphere(x = [0]) {
    return norm_sq(x, 2);
}

export function df_sphere(x = [0]) {
    return x.map(xi => 2 * xi);
}

/**
 * Gradient of f at x
 * @param {function} f The function
 * @param {number[]} x The x
 * @param {number} eps dx
 * @returns {number[]}
 */
export function grad(f, x = [0], eps = 0.0001) {
    let fx = f(x);
    return x.map((_, i) => (f(vec_add(x, eye(x.length, i), 1, eps)) - fx) / eps);
}

/**
 * Check if the gradient function is close to the numerical gradient
 * @param {function} f The function
 * @param {function} df The gradient
 * @param {number[]} x The x
 * @param {number} eps dx
 * @returns 
 */
export function check_grad(f, df, x = [0], eps = 0.0001) {
    return vec_close(df(x), grad(f, x, eps), 4);
}

/**
 * Optimization
 * @param {function} f Objective
 * @param {function} df Derivative
 * @param {number[]} init Initial value of x
 * @param {string} method GD, BF-GS, ADAM
 * @param {string} search none, inexact, exact
 * @param {number} max_it Max iteration
 * @param {number} eps Stopping criterion for norm of derivative 
 * @param {object} param Other parameters
 * @returns {object}
 */
export function optimize(f, df, init = [0], method = "BF-GS", search = "none", max_it = 100, eps = 0.0001, param = {}) {
    let x = init;
    let m = x.length;
    if (method == "" || method == "BF" + "GS") method = "BF-GS";
    if (method == "GD") param.alpha = param.alpha || 0.001;
    else if (method == "BF-GS") {
        param.b = eye(m);
        if (!df) df = xi => grad(f, xi, eps);
        param.dfx = df(x);
        search = "inexact";
    }
    else if (method == "ADAM") {
        param.beta1 = param.beta1 || 0.9;
        param.beta2 = param.beta2 || 0.999;
        param.alpha = param.alpha || 0.001;
        param.mt = rep(0, m);
        param.vt = rep(0, m);
    }
    let f0 = f(x);
    let df0 = norm(param.dfx);
    let ad_map = (mi, i) => mi / (Math.sqrt(param.vt[i]) + eps);
    for (let k = 0; k < max_it; k++) {
        let direction;
        if (method == "ADAM") {
            let gt = df(x);
            param.mt = vec_mul(vec_add(param.mt, gt, param.beta1, 1 - param.beta1), 1 / (1 - Math.pow(param.beta1, k)));
            param.vt = vec_mul(vec_add(param.vt, vec_mul(gt, gt), param.beta2, 1 - param.beta2), 1 / (1 - Math.pow(param.beta2, k)));
        }
        if (method == "GD") direction = df(x);
        else if (method == "BF-GS") direction = vec_mul(mat_dot_vec_col(param.b, param.dfx), -1);
        else if (method == "ADAM") direction = param.mv.map(ad_map);
        let scale = line_search(f, x, direction, search, param);
        let xp = vec_add(x, direction, 1, scale);
        let stop = !is_finite(xp) || k == max_it - 1;
        if (!stop && method == "BF-GS") {
            let dfp = df(xp);
            if (norm(dfp) < eps) stop = true;
            else {
                let dfx = param.dfx;
                let y = vec_add(dfp, dfx, 1, -1);
                let s = vec_mul(direction, scale);
                let sy = vec_dot(s, y);
                if (sy != 0) {
                    let ss = out_dot(s, s);
                    let by = mat_dot_vec_col(param.b, y);
                    let yby = vec_dot(y, by);
                    let bys = out_dot(by, s);
                    let syb = out_dot(s, by);
                    param.dfx = dfp;
                    param.b = mat_add(param.b, mat_add(ss, mat_add(bys, syb), (sy + yby) / (sy * sy), - 1 / sy));
                }
                else stop = true;
            }
        }
        if (stop) return ({ x: x, f: f(x), df: norm(df(x)), x0: init, f0: f0, df0: df0, it: k });
        else x = xp;
    }
    return ({ x: x, f: f(x), df: norm(df(x)), x0: init, f0: f0, df0: df0, it: max_it });
}

/**
 * Line search along a direction
 * @param {function} f Objective function
 * @param {number[]} x Initial x
 * @param {number[]} p Direction
 * @param {string} search none, inexact, exact
 * @param {object} param Parameters
 * @returns {number}
 */
export function line_search(f, x = [0], p = [0], search = "inexact", param = { tau: 0.5, c: 0.5, a: 1 }) {
    if (search == "" || search == "none") return param.alpha || 1;
    let m = vec_dot(p, p);
    let c = param.c || 0.5;
    let tau = param.tau || 0.5;
    let a = param.a || 1;
    let t = - c * m;
    for (let i = 0; i < 10; i++) {
        if (f(x) - f(vec_add(x, p, 1, a)) >= a * t) return a;
        a = tau * a;
    }
    return a;
}

// TODO L-BF-GS
export function l_bf_gs(f, df, init = [0]) {
    let x = init;
    let s = [rep(0, x.length)];
    let g = [df(init)];
    let y = [rep(0, x.length)];
    let rho = [1 / vec_dot(y, s)];
    let gam = [1];
    let beta = [];
    let xp = x;
    let h = eye(xp.length);
    let m = 0;
    for (let k = 1; k < 100; k++) {
        let q = g[k];
        let alpha = [];
        for (let i = k - 1; i >= k - m; i--) {
            alpha.push(rho[i] * vec_dot(s[i], q));
            q = vec_add(q, y[i], 1, - alpha[i]);
        }
        gam.push(vec_dot(s[k - 1], y[k - 1]) / vec_dot(y[k - 1], y[k - 1]));
        let h0 = mat_mul(eye(xp.length), gam[k]);
        let z = mat_dot_vec_col(h0, q);
        for (let i = k - m; i <= k - 1; i++) {
            beta.push(rho[i] * vec_dot(y[i][z]));
            z = vec_add(z, s[i], 1, alpha[i] - beta[i]);
        }
        z = vec_mul(z, -1);
        //x.push(vec_add(x, z));
    }
    console.log(x);
}
//#endregion

//#region Random
export function cdf_inversion(cdf = [0], u = 0) {
    for (let i = 0; i < cdf.length; i++) {
        if (u < cdf[i]) return i;
    }
    return cdf.length - 1;
}

/**
 * Generate seed
 * @param {string} x seed
 * @param {number} every changes every x days
 * @returns {any}
 */
export function rand_seed(x = "", every = 0) {
    if (x == "") Math.seedrandom();
    else if (every > 0) {
        let date = new Date();
        Math.seedrandom(x + Math.floor((date.getMonth() * 100 + date.getDate()) / every));
    }
    else Math.seedrandom(x);
}

/**
 * Compute gamma(alpha) TODO write new version
 * @param {number} alpha Alpha
 * @returns {any}
 */
export function gamma(alpha = 0) {
    return math.gamma(alpha);
}

/**
 * Compute the error function
 * @param {number} x z-score 
 * @returns 
 */
export function erf(x = 0) {
    return math.erf(x);
}

/**
 * Generate one random element 
 * @param {number[]} p Distribution
 * @returns {any}
 */
export function get_cdf(p) {
    let acc = 0;
    let cdf = p.map(pi => (acc += pi));
    cdf = cdf.map(c => Math.max(Math.min(c, 1), 0));
    if (cdf[cdf.length] < 1) cdf.push(1);
    return cdf;
}

/**
 * Generate a matrix of independent random variables
 * @param {function} rand_single The method to generate a single variable
 * @param {any[]} params The parameters
 * @param {number} n Number of rows or -1
 * @param {number} m Number of columns or -1
 * @returns {any}
 */
export function rand_mat(rand_single = rand, params = [], n = -1, m = -1) {
    if (n <= 0 && m <= 0) return rand_single(...params);
    else if (m <= 0) return Array.from({ length: n }, () => rand_single(...params));
    else return Array.from({ length: n }, () => rand_mat(rand_single, params, m));
}


export function rand_index(c1 = [0], c2 = [0], adjusted = true) {
    let table = contingency_table(c1, c2);
    let a = row_sum(table);
    let b = col_sum(table);
    let n = vec_sum(a);
    let as = a.reduce((s, ai) => s + choose(ai, 2), 0);
    let bs = b.reduce((s, bi) => s + choose(bi, 2), 0);
    let ns = table.reduce((si, ti) => si + ti.reduce((sij, tj) => sij + choose(tj, 2), 0), 0);
    let n2 = choose(n, 2);
    if (adjusted) return (ns - as * bs / n2) / (0.5 * (as + bs) - as * bs / n2);
    else return (a + b) / n2;
}

// TODO figure out what they do
export function rand_cpt(graph = [[0]], n_class = rep(2, graph.length)) {
    let n = graph.length;
    let cpt = rep(0, n, n, 2);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (graph[i][j] != 0) {
                cpt[i][j] = rand(0, 1, 2);
            }
        }
    }
}

/**
 * Check whether the rows are orthogonal
 * @param {number[][]} mat The matrix 
 * @param {boolean} unit Whether to check for unit vector 
 * @returns {boolean}
 */
export function check_orth(mat, unit = false, digit = 4) {
    let dt = 0;
    for (let i = 0; i < mat.length; i++) {
        for (let j = i + 1; j < mat.length; j++) {
            dt = vec_dot(mat[i], mat[j]);
            if (!close_to(dt, 0, digit)) return false;
        }
        if (unit && !close_to(vec_dot(mat[i], mat[i]), 1, digit)) return false;
    }
    return true;
}

/**
 * Random orthogonal row vectors
 * @param {number} n Dimensions 
 * @param {number} m Number of vectors
 * @param {boolean} normal Whether to normalize
 * @param {number} b Bounds for first vector
 */
export function rand_orth_mat(n = 3, m = n, normal = true, b = 1) {
    let r = rand(-b, b, m, n);
    let rp = gram_sch_mid_t(r, true, normal);
    return rp;
}

/**
 * Random symmetric integer matrix
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Size of matrix
 * @param {boolean} diag Whether diagonal is non-zero 
 * @returns {number[][]}
 */
export function rand_sym_int_mat(a = 0, b = 1, n = 3, diag = true) {
    let m = rand_int(a, b, n, n);
    for (let i = 0; i < n; i++) {
        if (!diag) m[i][i] = 0;
        for (let j = 0; j < i; j++) {
            m[i][j] = m[j][i];
        }
    }
    return m;
}

/**
 * Random symmetric integer matrix
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Size of matrix
 * @param {boolean} diag Whether diagonal is non-zero 
 * @returns {number[][]}
 */
export function rand_sym_mat(a = 0, b = 1, n = 3, diag = true) {
    let m = rand(a, b, n, n);
    for (let i = 0; i < n; i++) {
        if (!diag) m[i][i] = 0;
        for (let j = 0; j < i; j++) {
            m[i][j] = m[j][i];
        }
    }
    return m;
}

/**
 * Random distributions: if m <= 0, return vector, else return transition matrix
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_transition(n = 3, m = -1) {
    if (m <= 0) return normalize_sum(rand(1, 10, n));
    else return normalize_sum_by_row(rand(1, 10, n, m));
}

export function rand_zero_sum_nash(a = -10, b = 10, n = 3, m = 3, one = false) {
    let payoff = rand_int(a, b, n, m);
    let possible = [];
    let ne = 0;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            let temp = payoff[i][j];
            payoff[i][j] = Number.POSITIVE_INFINITY;
            let min = Math.min(...get_row(payoff, i));
            payoff[i][j] = Number.NEGATIVE_INFINITY;
            let max = Math.max(...get_col(payoff, j));
            payoff[i][j] = temp;
            if (temp > max && temp < min) ne++;
            if (max < min) possible.push([i, j, max, min]);
        }
    }
    if (ne > 0) return payoff;
    else if (possible.length > 0) {
        let change = rand_elem(possible);
        payoff[change[0]][change[1]] = rand_int(change[2], change[3]);
        return payoff;
    }
    else return rand_zero_sum_nash(a, b, n, m);
}

/**
 * Generate uniform random integer from a to b, include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number|number[]} not What to avoid
 * @returns {any}
 */
export function rand_int_not(a = 0, b = 1, not = [], n = -1, m = -1) {
    if (n <= 0 && m <= 0) {
        if (a == b) return a;
        else {
            let c = rand_int(a, b);
            if (is_vec(not)) {
                while (not.includes(c)) c = rand_int(a, b);
            } else {
                while (c == not) c = rand_int(a, b);
            }
            return c;
        }
    }
    else return rand_mat(rand_int_not, [a, b, not], n, m);
}

/**
 * Generate n x m matrix with uniform random integer from a to b, include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_int(a = 0, b = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return Math.floor(rand(a, b + 1));
    else return rand_mat(rand_int, [a, b], n, m);
}

/**
 * Generate n x m matrix with uniform random integer from a to b by by, include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} by Step
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_int_by(a = 0, b = 1, by = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return rand_int(0, (b - a) / by) * by + a;
    else return rand_mat(rand_int_by, [a, b, by], n, m);
}

/**
 * Generate n x m matrix with uniform random number from a to b, not include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand(a = 0, b = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return Math.random() * Math.abs(a - b) + Math.min(a, b);
    else return rand_mat(rand, [a, b], n, m);
}

/**
 * Generate uniform random from a to b, not include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number|number[]} not What to avoid
 * @returns {any}
 */
export function rand_not(a = 0, b = 1, not = [], n = -1, m = -1, limit = 10000) {
    if (n <= 0 && m <= 0) {
        if (a == b) return a;
        else {
            let c = rand(a, b);
            let ct = 0;
            if (typeof not == "number") {
                while (c == not && ct < limit) {
                    c = rand(a, b);
                    ct++;
                }
            }
            else {
                while (not.includes(c) && ct < limit) {
                    c = rand(a, b);
                    ct++;
                }
            }
            return c;
        }
    }
    else return rand_mat(rand_not, [a, b, not], n, m);
}

/**
 * Generate uniform random from a to b, not include b after rounding
 * @param {number} a Min
 * @param {number} b Max
 * @param {number|number[]} not What to avoid
 * @param {number} dx Rounding
 * @param {boolean} dg Whether to round to significant digit
 * @returns {any}
 */
export function rand_round_not(a = 0, b = 1, not = [], dx = 4, dg = true, n = -1, m = -1, limit = 10000) {
    if (n <= 0 && m <= 0) {
        if (a == b) return a;
        else {
            let c = round(rand(a, b), dx, dg);
            let ct = 0;
            if (typeof not == "number") {
                while (c == not && ct < limit) {
                    c = round(rand(a, b), dx, dg);
                    ct++;
                }
            }
            else {
                while (not.includes(c) && ct < limit) {
                    c = round(rand(a, b), dx, dg);
                    ct++;
                }
            }
            return c;
        }
    }
    else return rand_mat(rand_round_not, [a, b, not, dx, dg], n, m);
}

/**
 * Random Chi squared
 * @param {number} df Degree of Freedom
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_chi_sq(df = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) {
        let chi = 0;
        let nr;
        for (let i = 0; i < df; i++) {
            nr = rand_norm();
            chi += nr * nr;
        }
        return chi;
    }
    else return rand_mat(rand_chi_sq, [df], n, m);
}

/**
 * PDF of Chi squared
 * @param {number} x X
 * @param {number} df Degrees of freedom
 * @returns {number}
 */
export function pdf_chi_sq(x = 0, df = 1) {
    return 1 / (Math.pow(2, 0.5 * df) * gamma(0.5 * df)) * Math.pow(x, 0.5 * df - 1) * Math.exp(- 0.5 * x);
}

/**
 * Random T
 * @param {number} df Degree of Freedom
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_t(df = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return rand_norm() * Math.sqrt(df / rand_chi_sq(df));
    else return rand_mat(rand_t, [df], n, m);
}

/**
 * PDF of T
 * @param {number} x X
 * @param {number} df Degrees of freedom
 * @returns {number}
 */
export function pdf_t(x = 0, df = 1) {
    return gamma(0.5 * (df + 1)) / (Math.sqrt(df * Math.PI) * gamma(0.5 * df)) * Math.pow(1 + x * x / df, - 0.5 * (df + 1));
}

/**
 * Random Beta
 * @param {number} alpha Degrees of freedom 1
 * @param {number} beta Degrees of freedom 2
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_beta(alpha = 1, beta = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) {
        let x = rand_gamma(alpha, 1);
        let y = rand_gamma(beta, 1);
        return x / (x + y);
    }
    else return rand_mat(rand_beta, [alpha, beta], n, m);
}

/**
 * PDF of Beta
 * @param {number} x X
 * @param {number} alpha Degrees of freedom 1
 * @param {number} beta Degrees of freedom 2
 * @returns {number}
 */
export function pdf_beta(x = 0, alpha = 1, beta = 1) {
    return Math.pow(x, alpha - 1) * Math.pow(1 - x, beta - 1) * gamma(alpha + beta) / gamma(alpha) / gamma(beta);
}

/**
 * Random Geometric
 * @param {number} p Probability of success
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_geom(p = 0.5, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return Math.ceil(Math.log(rand()) / Math.log(1 - p));
    else return rand_mat(rand_geom, [p], n, m);
}

/**
 * PDF of Geometric
 * @param {number} x X
 * @param {number} p Probability of success
 * @returns {number}
 */
export function pdf_geom(x = 0, p = 0.5) {
    return p * Math.pow(1 - p, x - 1);
}

/**
 * Random Exponential
 * @param {number} lambda Rate
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_exp(lambda = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return -Math.log(rand()) / lambda;
    else return rand_mat(rand_exp, [lambda], n, m);
}

/**
 * PDF of Exponential
 * @param {number} x X
 * @param {number} lambda Rate
 * @returns {number}
 */
export function pdf_exp(x = 0, lambda = 1) {
    return lambda * Math.exp(- lambda * x);
}

/**
 * Random Gamma
 * @param {number} alpha Degrees of freedom 1
 * @param {number} beta Degrees of freedom 2
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_gamma(alpha = 1, beta = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) {
        let k = Math.floor(alpha);
        let delta = alpha - k;
        let u = rand();
        let v = rand();
        let w = rand();
        let iter = 0;
        let xi = 0; // TODO this is wrong
        let eta, xd, ex;
        let int_part = 0;
        for (let i = 0; i < k; i++) int_part += Math.log(rand());
        while (iter < 100) {
            xd = Math.pow(xi, delta - 1);
            ex = Math.exp(-xi);
            if (u < Math.E / (Math.E + delta)) {
                xi = Math.pow(v, 1 / delta);
                eta = w * xd;
            }
            else {
                xi = 1 - Math.log(v);
                eta = w * ex;
            }
            if (eta <= xd * ex) return (xi - int_part) / beta;
            iter++;
        }
        return alpha / beta;
    }
    else return rand_mat(rand_gamma, [alpha, beta], n, m);
}

/**
 * PDF of Gamma
 * @param {number} x X
 * @param {number} alpha Degrees of freedom 1
 * @param {number} beta Degrees of freedom 2
 * @returns {number}
 */
export function pdf_gamma(x = 0, alpha = 1, beta = 1) {
    return Math.pow(beta, alpha) / gamma(alpha) * Math.pow(x, alpha - 1) * Math.exp(- beta * x);
}

/**
 * Generate n x m matrix with normal random number
 * @param {number} mu Mean
 * @param {number} sig Standard deviation
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns {any}
 */
export function rand_norm(mu = 0, sig = 1, n = -1, m = -1) {
    if (n <= 0 && m <= 0) return mu + sig * Math.sqrt(-2 * Math.log(rand() + Number.EPSILON)) * Math.cos(2 * Math.PI * rand());
    else return rand_mat(rand_norm, [mu, sig], n, m);
}

/**
 * Generate a vector inside a sphere centered at x with radius r
 * @param {number[]} x Center
 * @param {number} r Radius
 * @returns {number[]}
 */
export function rand_sphere(x = [0, 0, 0], r = 1) {
    let n = x.length;
    let z = rand(-r, r, n);
    while (norm_sq(z) > r) z = rand(-r, r, n);
    return vec_add(z, x);
}

/**
 * PDF of Normal
 * @param {number} x X
 * @param {number} mu Mean
 * @param {number} sig Standard deviation
 * @returns {number}
 */
export function pdf_norm(x = 0, mu = 0, sig = 1) {
    let z = (x - mu) / sig;
    return 1.0 / sig / Math.sqrt(2 * Math.PI) * Math.exp(-0.5 * z * z);
}

/**
 * Cholesky decomposition
 * @param {number[][]} a The matrix
 */
export function cholesky(a = [[]]) {
    let n = a.length;
    let l = rep(0, n, n);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
            l[i][j] = a[i][j] / l[j][j];
            for (let k = 0; k < j; k++) l[i][j] -= l[i][k] * l[j][k] / l[j][j];
        }
        l[i][i] = a[i][i];
        for (let j = 0; j < i; j++) l[i][i] -= l[i][j] * l[i][j];
        l[i][i] = Math.sqrt(l[i][i]);
    }
    return l;
}

/**
 * Generate multi-variate normal
 * @param {number[]} mu Mean
 * @param {number[][]} sig Covariance
 * @param {number} n Number
 * @returns {any}
 */
export function rand_mul_norm(mu = [0], sig = [[1]], n = -1, c = []) {
    if (!c.length) return rand_mul_norm(mu, sig, n, cholesky(sig));
    else {
        if (n < 0) {
            let z = rand_norm(0, 1, mu.length);
            return vec_add(mu, mat_mul(c, z));
        }
        else return Array.from({ length: n }, () => rand_mul_norm(mu, sig, -1, c));
    }
}

/**
 * Generate n x 2 matrix with correlated normal random number
 * @param {number[]} mu Mean
 * @param {number[][]} sig Standard deviation
 * @param {number} n Number of rows
 * @returns {any}
 */
export function rand_bi_norm(mu = [0], sig = eye(mu.length), n = -1) {
    if (n <= 0) {
        let u1 = rand() + Number.EPSILON;
        let u2 = rand();
        let s = Math.sqrt(-2 * Math.log(u1));
        let z1 = s * Math.cos(2 * Math.PI * u2);
        let z2 = s * Math.sin(2 * Math.PI * u2);
        let s1 = Math.sqrt(Math.abs(sig[0][0]));
        let s2 = Math.sqrt(Math.abs(sig[1][1]));
        let rho = clamp((sig[0][1] || sig[1][0]) / s1 / s2, -1, 1);
        return [mu[0] + s1 * z1, mu[1] + s2 * rho * z1 + s2 * Math.sqrt(1 - rho * rho) * z2];
    }
    else return Array.from({ length: n }, () => rand_bi_norm(mu, sig));
}

export function rand_dir(n = 2, l = 1) {
    let x = rand_norm(0, 1, n);
    return unit_vec(x, l);
}

/**
 * Generate one sign +1 or -1
 * @returns {any}
 */
export function rand_sign() {
    return rand() < 0.5 ? -1 : 1;
}

/**
 * Generate one random element (discrete distribution)
 * @param {number[]} p Distribution
 * @param {any[]} x Random variable
 * @returns {any}
 */
export function rand_dist(p = [0.5, 0.5], x = seq(0, p.length - 1, 1), n = -1, m = -1, cdf_check = true) {
    let cdf = cdf_check ? get_cdf(p) : p;
    if (n <= 0 && m <= 0) {
        let u = rand(0, 1);
        let i = 0;
        while (u > cdf[i]) i++;
        if (cdf.length == x.length) return x[i];
        else return i;
    }
    else if (m <= 0) return Array.from({ length: n }, () => rand_dist(cdf, x, -1, -1, false));
    else return Array.from({ length: n }, () => rand_dist(cdf, x, m, -1, false));
}

/**
 * Generate n x 1 vector with unique uniform random integer from a to b, include b
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Number of rows
 * @returns {number[]}
 */
export function rand_unique_int_vec(a = 0, b = 1, n = 2) {
    if (n > b - a + 1) return seq(a, b, 1);
    let vec = [];
    for (let i = 0; i < n; i++) {
        let t = rand_int(a, b);
        if (!vec.includes(t)) vec.push(t);
        else i--;
    }
    return vec;
}

/**
 * Generate n x 1 vector with unique uniform random number from a to b, including a
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Number of rows
 * @returns {any}
 */
export function rand_unique_vec(a = 0, b = 1, n = 2) {
    if (a == b) return rep(a, n);
    let vec = [];
    for (let i = 0; i < n; i++) {
        let t = rand(a, b);
        if (!vec.includes(t)) vec.push(t);
        else i--;
    }
    return vec;
}

/**
 * Generate n x 1 vector TODO figure out what this is and why
 * @param {number} a Min
 * @param {number} b Max
 * @param {number} n Number of rows
 * @param {number} m Number of columns
 * @returns 
 */
export function rand_unique_int_columns(a = 0, b = 1, n = 1, m = 1) {
    let unique = rand_unique_int_vec(a, b, n);
    let x = [];
    if (m == 1) x = unique.map(ui => [ui]);
    else {
        x = rand_int(a, b, n, m - 1);
        x = x.map((xi, i) => [unique[i], ...xi]);
    }
    return x;
}

/** 
 * Random basis vector (1, 0, 0), (0, 1, 0), (0, 0, 1)
 * @param {number} n Dimension 
 */
export function rand_basis_vec(n = 2) {
    let vec = rep(0, n);
    let pos = rand_int(0, n - 1);
    vec[pos] = 1;
    return vec;
}

/**
 * Get a random element of list
 * @param {any[]} list The original list
 * @returns {any}
 */
export function rand_elem(list = [1], n = -1, m = -1) {
    if (n <= 0 && m <= 0) return list[rand_int(0, list.length - 1)];
    else if (m <= 0) return Array.from({ length: n }, () => rand_elem(list));
    else return Array.from({ length: n }, () => rand_elem(list, m));
}

/**
 * Split n into m bins
 * @param {number} n Total number
 * @param {number} m Bins 
 * @param {boolean} empty Whether to allow empty bins
 */
export function rand_split(n = 10, m = 2, empty = true) {
    let t = Math.floor(empty ? n : Math.max(n - m, 0));
    let bins = rep(empty ? 0 : 1, m);
    for (let i = 0; i < t; i++) {
        bins[rand_int(0, m - 1)]++;
    }
    return bins;
}

/**
 * Get a random subset of list
 * @param {any[]} list The original list
 * @param {number} s The size of subset
 * @returns {any}
 */
export function rand_subset(list = [1], s = 1) {
    return get_i(list, rand_subset_index(list.length, s));
}

/**
 * Get a random subset index
 * @param {number} n The size of original list (from 0 to n - 1)
 * @param {number} s The size of subset
 * @returns {any}
 */
export function rand_subset_index(n = 1, s = 1) {
    let t = seq(0, n - 1, 1);
    shuffle(t);
    if (s < n) t.splice(s, n - s);
    return t;
}

/**
 * Get a random partition TODO figure out what this is and why
 * @param {number} n Size
 * @param {number} k Position
 * @param {number} min Minimum
 */
export function rand_partition(n = 2, k = 1, min = 0) {
    if (n - min * k <= 0) return rep(min, k);
    let list = seq(1, n + k - 1, 1);
    let a = rand_subset(list, k - 1);
    a.sort((i, j) => i - j);
    a.push(n + k);
    return a.map((ai, i) => i == 0 ? ai - 1 : ai - a[i - 1] - 1);
}

/**
 * Fisher-Yates Shuffle in place
 * @param {any[]} a Array
 * @param {number} before Exclude index after this
 * @returns {any}
 */
export function shuffle(a = [0], before = a.length - 1) {
    let n = Math.min(a.length - 1, before);
    let t = a[0];
    let i;
    while (n > 0) {
        i = rand_int(0, n);
        t = a[n];
        a[n] = a[i];
        a[i] = t;
        n--;
    }
    return a;
}

export function shuffle_page(inn = "", out = inn) {
    let vec = get_vec(inn);
    shuffle(vec);
    set_str(vec_to_str_line(vec), out);
}

export function rand_perm(n = 2) {
    return shuffle(seq(0, n - 1, 1));
}

/**
 * Generate a random tree rooted at 0
 * @param {number} n The number of nodes
 * @returns {any}
 */
export function rand_tree(n = 5, depth = n) {
    let list = [-1];
    for (let i = 1; i < n; i++) list.push(rand_int(0, i - 1));
    let mat = rep(0, n, n);
    for (let i in list) {
        if (list[i] >= 0) mat[list[i]][i] = 1;
    }
    if (max_depth(mat, 0) > depth) return rand_tree(n, depth);
    else return mat;
}

/**
 * Generate a random directed graph without self loop
 * @param {number} n The number of nodes
 * @param {number} p The probability of adding an edge
 * @returns {any}
 */
export function rand_digraph(n = 5, p = 0.5) {
    let mat = rand_tree(n);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            mat[i][j] = (mat[i][j] == 1 || mat[j][i] == 1) ? mat[i][j] : rand_dist([p, 1 - p], [1, 0]);
        }
        mat[i][i] = 0;
    }
    return mat;
}

/**
 * Generate a random undirected graph
 * @param {number} n The number of nodes
 * @param {number} p The probability of adding an edge
 * @returns {any}
 */
export function rand_und_graph(n = 5, p = 0.5) {
    let mat = rand_tree(n);
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            mat[i][j] = rand_dist([p, 1 - p], [1, 0]);
            mat[j][i] = mat[i][j];
        }
        mat[i][i] = 0;
    }
    return mat;
}

/**
 * Generate a random graph
 * @param {number} n The number of nodes
 * @param {number} p The probability of adding an edge
 * @returns {any}
 */
export function rand_graph(n = 5, p = 0.5) {
    let g = rep(0, n, n);
    for (let i in g) {
        for (let j in g[i]) {
            g[i][j] = rand_dist([p, 1 - p], [1, 0]);
        }
    }
    return g;
}

/**
 * Generate a random directed acyclic graph
 * @param {number} n The number of nodes
 * @param {number} p The probability of adding an edge
 * @returns {any}
 */
export function rand_dag(n = 5, p = 0.5) {
    let g = rep(0, n, n);
    for (let i in g) {
        for (let j in g[i]) {
            if (i < j) g[i][j] = rand_dist([p, 1 - p], [0, 1]);
        }
    }
    let rs = row_sum(g);
    let cs = col_sum(g);
    for (let i in g) {
        if (rs[i] == 0 && cs[i] == 0) g[i][rand_int(0, n - 1)] = 1;
    }
    return g;
}

/**
 * Generate a random weighted directed acyclic graph
 * @param {number} n The number of nodes
 * @param {number} p The probability of adding an edge
 * @returns {any}
 */
export function rand_w_dag(n = 5, p = 0.5, a = 1, b = 9) {
    let g = rand_dag(n, p);
    for (let i in g) {
        for (let j in g[i]) {
            if (g[i][j] != 0) g[i][j] = rand_int(a, b);
        }
    }
    return g;
}

export function rand_map_graph(x = [[0, 0]], k_min = 3, k_max = 5) {
    let n = x.length;
    let g = rep(0, n, n);
    let p = pair_dist(x);
    let k = 0;
    let nn = [];
    for (let i = 0; i < n; i++) {
        k = rand_int(k_min, k_max);
        nn = arg_min_k(p[i], k);
        for (let j of nn) {
            g[i][j] = 1;
            g[j][i] = 1;
        }
    }
    return g;
}
//#endregion

//#region Statistics
/**
 * Find the mean
 * @param {number[]} x The x
 * @returns {number}
 */
export function mean(x = [0]) {
    if (x.length == 0) return 0;
    else return vec_sum(x) / x.length;
}

/**
 * Find the mean of high dimensional
 * @param {number[][]} x The x
 * @param {number[]} ws The weights
 * @param {boolean} normal Whether to normalize weights
 * @returns {number[]}
 */
export function center(x = [[0]], ws = [], normal = true) {
    if (ws.length) {
        let w = normal ? normalize_sum(ws, 1) : ws;
        return col_sum(x.map((xi, i) => vec_mul(xi, w[i])));
    }
    else return vec_mul(col_sum(x), 1 / x.length);
}

/**
 * Find the median
 * @param {number[]} x The x
 * @returns {number}
 */
export function median(x = [0]) {
    let s = arg_sort(x);
    let n = x.length;
    if (n % 2) return x[s[(n - 1) / 2]];
    else return 0.5 * (x[s[n / 2]] + x[s[n / 2 - 1]]);
}

/**
 * Find the variance
 * @param {number[]} x The x
 * @param {boolean} sample Whether to use sample variance
 * @returns {number}
 */
export function variance(x = [0], sample = false) {
    let mu = mean(x);
    let m2 = x.reduce((s, xi) => s + (xi - mu) * (xi - mu), 0);
    return m2 / (x.length - (sample ? 1 : 0));
}

/**
 * Covariance matrix
 * @param {number[][]|number[]} x The data
 * @param {number[]} y The other column
 * @param {boolean} sample Whether to use sample covariance
 * @returns {any}
 */
export function cov(x = [[0]], y = [0], sample = false) {
    if (is_mat(x)) {
        let means = col_mean(x);
        let center = mat_add_vec_row(x, means, 1, -1);
        let m = x[0].length;
        let c = rep(0, m, m);
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < m; j++) {
                if (i <= j) c[i][j] = mat_dot_cols(center, i, j);
                else c[i][j] = c[j][i];
            }
        }
        return mat_mul(c, 1 / m);
    }
    else return 1 / (Math.min(x.length, y.length) - (sample ? 1 : 0)) * vec_dot(vec_add(x, -mean(x)), vec_add(y, -mean(y)));
}

/**
 * Correlation matrix
 * @param {number[][]|number[]} x The data
 * @param {number[]} y The other column
 * @returns {any}
 */
export function corr(x = [[0]], y = [0]) {
    if (is_mat(x)) {
        let c = cov(x);
        let m = x[0].length;
        let r = rep(0, m, m);
        let v = rep(0, m);
        for (let i = 0; i < m; i++) v[i] = Math.sqrt(c[i][i]);
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < m; j++) {
                if (i < j) r[i][j] = c[i][j] / v[i] / v[j];
                else if (i == j) r[i][j] = 1;
                else r[i][j] = r[j][i];
            }
        }
        return c;
    }
    else return cov(x, y) / Math.sqrt(variance(x)) / Math.sqrt(variance(y));
}

/**
 * Round to nearest bin, bin can be #bins, or [0, 1, 2, ...], or [[0, 1], [0, 1]]
 * @param {number|number[]|number[][]} x The number
 * @param {number|number[]|number[][]} bin The bins
 * @returns {any}
 */
export function round_to_bin(x = 0, bin = 0, index = true, def = 0, det = def) {
    if (is_vec(x)) {
        if (!is_vec(bin)) return round_to_bin(x, seq(mat_min(x), mat_max(x), 0, bin), index, def, det);
        else return x.map(xi => round_to_bin(xi, bin, index, def, det));
    }
    else {
        if (is_mat(bin)) {
            for (let i in bin) {
                if (bin[i].length > 2 && x >= bin[i][0] && x <= bin[i][1]) return (index ? Number(i) : 0.5 * (bin[i][0] + bin[i][1]));
            }
        }
        else if (is_vec(bin)) {
            if (x < bin[0]) return (index ? -1 : def);
            for (let i = 1; i < bin.length; i++) {
                if (x >= bin[i - 1] && x <= bin[i]) return (index ? i - 1 : 0.5 * (bin[i - 1] + bin[i]));
            }
            return (index ? bin.length - 1 : det);
        }
        return (index ? -1 : def);
    }
}


/**
 * Compute n choose x
 * @param {number} n Total
 * @param {number} x Choice
 */
export function choose(n = 1, x = 0) {
    if (n < x) return 0;
    else if (x > n / 2) return choose(n, n - x);
    else return factorial(n, n - x) / factorial(x);
}

/**
 * Factorial
 * @param {number} n The number
 */
export function factorial(n = 1, limit = 1) {
    return n <= limit ? 1 : n * factorial(n - 1, limit);
}

export function distribution(y = [0], m = -1) {
    let hist = hist_int(y, m);
    let n = y.length;
    return hist.map(hi => hi / n);
}

export function transition(y = [0], m = -1) {
    let n = (m > 1 ? m - 1 : Math.max(...y) + 1);
    let mat = rep(0, n, n);
    for (let i = 1; i < y.length; i++) {
        mat[Math.floor(y[i - 1])][Math.floor(y[i])]++;
    }
    return normalize_sum_by_row(mat);
}

/**
 * Compute the entropy based on data
 * @param {number[]} y The complete vector
 * @returns {any}
 */
export function entropy(y = [0]) {
    return entropy_count(hist_int(y));
}

/**
 * Compute the entropy based on counts
 * @param {number[]} c The counts
 * @returns {any}
 */
export function entropy_count(c = [0]) {
    let total = vec_sum(c);
    return c.reduce((s, ci) => s - ci / total * (ci != 0 ? Math.log2(ci / total) : 0), 0);
}

/**
 * Compute the entropy based on data
 * @param {number[]|number[][]} x The complete vector x
 * @param {number} t The threshold
 * @param {number} j The column if x is a matrix
 * @returns {any}
 */
export function entropy_bin(x = [0], t = 0, compare = "<=", j = -1) {
    let com = str_to_fun(compare);
    let xj = is_mat(x) ? get_col(x, Math.max(j, 0)) : x;
    let xn = xj.map(xji => (com(xji, t) ? 0 : 1));
    return entropy(xn);
}

/**
 * Compute the conditional entropy based on counts
 * @param {number[]} y The counts of y
 * @param {number[]|number[][]} c The counts of x, (x = 0, x = 1) for y = 0, then (x = 0, x = 1) for y = 1
 * @returns {any}
 */
export function cond_entropy_count(y = [0], c = [[0]]) {
    if (c.length == 0) return 0;
    let cx = is_mat(c) ? c : reshape(c, y.length);
    let total = mat_sum(cx);
    let mx = col_sum(cx);
    return cx.reduce((s, mi) => mi.reduce((ss, mj, i) => ss - mj / total * (mj != 0 ? Math.log2(mj / mx[i]) : 0), s), 0);
}

// TODO combine rep() and zero_vec() etc.

/**
 * Compute the conditional entropy based on data
 * @param {number[]} y The complete vector y
 * @param {number[]|number[][]} x The complete vector x
 * @param {number} j The column if x is a matrix
 * @returns {any}
 */
export function cond_entropy(y = [0], x = [0], j = -1) {
    let xj = is_mat(x) ? get_col(x, Math.max(j, 0)) : x;
    return cond_entropy_count([], hist_int(y, -1, xj, -1));
}

/**
 * Compute the conditional entropy based on data
 * @param {number[]} y The complete vector y
 * @param {number[]|number[][]} x The complete vector x
 * @param {number} t The threshold
 * @param {number} j The column if x is a matrix
 * @returns {any}
 */
export function cond_entropy_bin(y = [0], x = [0], t = 0, compare = "<=", j = -1) {
    let com = str_to_fun(compare);
    let xj = is_mat(x) ? get_col(x, Math.max(j, 0)) : x;
    let xn = xj.map(xji => (com(xji, t) ? 0 : 1));
    return cond_entropy(y, xn);
}

/**
 * Compute the conditional entropy based on counts
 * @param {number[]} y The counts of y
 * @param {number[]|number[][]} c The counts of x, (x = 0, x = 1) for y = 0, then (x = 0, x = 1) for y = 1
 * @returns {any}
 */
export function info_gain_count(y = [0, 0], c = [0, 0, 0, 0], ratio = false) {
    let cx = is_mat(c) ? c : reshape(c, y.length);
    let cy = row_sum(cx);
    let ig = entropy_count(cy) - cond_entropy_count(cy, cx);
    if (ratio) return ig / entropy_count(col_sum(cx));
    else return ig;
}

/**
 * Compute the conditional entropy based on data
 * @param {number[]} y The complete vector y
 * @param {number[]|number[][]} x The complete vector x
 * @param {number} j The column if x is a matrix
 * @returns {any}
 */
export function info_gain(y = [0], x = [0], j = -1, ratio = false) {
    let xj = is_mat(x) ? get_col(x, Math.max(j, 0)) : x;
    let ig = entropy(y) - cond_entropy(y, xj);
    if (ratio) return ig / entropy(xj);
    else return ig;
}

/**
 * Compute the conditional entropy based on data
 * @param {number[]} y The complete vector y
 * @param {number[]|number[][]} x The complete vector x
 * @param {number} t The threshold
 * @param {number} j The column if x is a matrix
 * @returns {any}
 */
export function info_gain_bin(y = [0], x = [0], t = 0, compare = "<=", j = -1, ratio = false) {
    let xj = is_mat(x) ? get_col(x, Math.max(j, 0)) : x;
    let ig = entropy(y) - cond_entropy_bin(y, xj, t, compare);
    if (ratio) {
        let h = entropy_bin(xj, t, compare);
        if (h == 0) return 0;
        else return ig / h;
    }
    else return ig;
}

/**
 * Mode (Majority)
 * @param {number[]} x The list
 * @param {boolean} all Whether to return all
 * @returns {any}
 */
export function mode(x = [0], all = false, priority = []) {
    let set = to_set(x);
    let count = x.reduce((s, i) => incr(s, set.indexOf(i)), rep(0, set.length));
    if (all) return get_row(x, arg_max(count, true));
    else if (priority.length) return first_in_list(get_row(x, arg_max(count, true)), priority);
    else return x[arg_max(count)];
}

// TODO check this is correct

export function int_to_cat(y = [0]) {
    let min = Math.floor(Math.min(...y));
    return y.map(yi => Math.floor(yi) - min);
}

// TODO Check this is correct?

/**
 * Count number of categories
 * @param {number[]|number[][]} y The values
 * @returns 
 */
export function n_cat(y = [0]) {
    if (is_mat(y, true)) return n_cat(y.map(yi => n_cat(yi))) - 1;
    else if (is_vec(y) && y.length) return Math.ceil(Math.max(...y)) + 1;
    else return 0;
}

/**
 * Generate the histogram
 * @param {number[]} x The list of numbers
 * @param {number|number[]|number[][]} bins Either number of bins, or partitions, or [min, max] pairs
 * @param {boolean} int Whether is integer
 * @param {boolean} percent Whether to use percentage
 * @returns {number[]}
 */
export function hist(x = [], bins = -1, int = false, percent = false) {
    if (percent) {
        let freq = hist(x, bins, int, false);
        let total = vec_sum(freq);
        return freq.map(fi => fi / total);
    }
    else if (is_mat(bins)) {
        let freq = rep(0, bins.length);
        for (let xi of x) {
            let ind = -1;
            for (let i in bins) {
                if (bins[i].length > 1 && xi >= bins[i][0] && xi <= bins[i][1]) ind = Number(i);
            }
            if (ind >= 0) freq[ind]++;
        }
        return freq;
    }
    else if (is_vec(bins)) {
        let ts = [];
        for (let i = 1; i < bins.length; i++) {
            ts.push([bins[i - 1], bins[i]]);
        }
        return hist(x, ts);
    }
    else if (int) return hist_int(x, bins);
    else {
        if (bins <= 0) bins = 10;
        let mx = Math.max(...x) + 0.1 / bins;
        let mn = Math.min(...x);
        let dx = (mx - mn) / bins;
        let list = rep(0, bins);
        x.forEach(xi => list[Math.floor((xi - mn) / dx)]++);
        return list;
    }
}

/**
 * Compute the frequencies of integers
 * @param {number[]} y List of number 
 * @param {number} m Number of categories or max y value + 1
 * @param {number[]} x List of number 2
 * @param {number} mx Number of categories or max x value + 1
 * @returns 
 */
export function hist_int(y = [0], m = -1, x = [], mx = -1) {
    let n = (m > 1 ? m : Math.max(...y) + 1);
    if (x.length) {
        let nx = (mx > 1 ? mx : Math.max(...x) + 1);
        let list = rep(0, n, nx);
        y.forEach((yi, i) => list[Math.floor(yi)][Math.floor(x[i])]++);
        return list;
    }
    else {
        let list = rep(0, n);
        y.forEach(i => list[Math.floor(i)]++);
        return list;
    }
}

export function tabulate(x = []) {
    let cat = get_cat(x);
    cat = sort(cat);
    let fre = hist_str(x, cat);
    return cat.map((ci, i) => [ci, fre[i]]);
}

/**
 * Get the list of unique elements in an array
 * @param {any[]|any[][]} x The data
 * @returns {any}
 */
export function get_cat(x = []) {
    let cat = [];
    if (is_mat(x)) {
        for (let xi of x) {
            for (let xij of xi) {
                if (index_of(cat, xij) < 0) cat.push(xij);
            }
        }
    }
    else {
        for (let xi of x) {
            if (index_of(cat, xi) < 0) cat.push(xi);
        }
    }
    return cat;
}

/**
 * Bar chart version
 * @param {string[]|number[]} x The list
 * @param {string[]} cat The categories
 * @param {boolean} contain Whether to check for substring
 * @returns {number[]}
 */
export function hist_str(x = [], cat = get_cat(x), contain = false) {
    let count = rep(0, cat.length);
    for (let xi of x) {
        let ind = (contain ? indices_of(cat, String(xi), true) : [index_of(cat, xi)]);
        if (ind.length && ind[0] >= 0) {
            for (let ii of ind) count[ii]++;
        }
    }
    return count;
}

/**
 * Bar chart version
 * @param {string[]|number[]} x The list
 * @param {string[]|number[]} y The list
 * @param {string[]} cx The categories
 * @param {string[]} cy The categories
 * @param {boolean} contain Whether to check for substring
 * @returns {number[][]}
 */
export function hist_switch(x = [], y = [], cx = get_cat(x), cy = get_cat(y), contain = false) {
    let count = rep(0, cx.length, cy.length);
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
        let ix = (contain ? indices_of(cx, String(x[i]), true) : [index_of(cx, x[i])]);
        let iy = (contain ? indices_of(cy, String(y[i]), true) : [index_of(cy, y[i])]);
        if (ix.length && iy.length && ix[0] >= 0 && iy[0] >= 0) {
            for (let ii of ix) {
                for (let jj of iy) count[ii][jj]++;
            }
        }
    }
    return count;
}
//#endregion

//#region Data Analysis
export function ts_diff(x = [0]) {
    let dx = x.map((xi, i) => i > 0 ? xi - x[i - 1] : 0);
    dx.splice(0, 1);
    return dx;
}

export function test_analysis(file = "@output", start = "0") {
    let g = str_to_mat_line(get_str(field_name(file)));
    let s = get_num(start, 0);
    for (let gi of g) gi.splice(0, s);
    let max = mat_max_by_col(g);
    g = g.map(gi => gi.map((gij, j) => gij / max[j]));
    let total = row_sum(g);
    console.log(g);
    let p = vec_mul(col_sum(g), 1 / g.length);
    let r = rpb(g, total);
    console.log(total, p, r);
}


export function contingency_table(c1 = [0], c2 = [0]) {
    let k = Math.max(Math.max(...c1), Math.max(...c2)) + 1;
    let table = rep(0, k, k);
    for (let i = 0; i < Math.min(c1.length, c2.length); i++) table[clamp(c1[i], 0, k - 1)][clamp(c2[i], 0, k - 1)]++;
    return table;
}

/**
 * Find the PROB for the matrix
 * @param {number[]|number[][]} grades 
 * @returns 
 */
export function prb(grades = [[0]]) {
    if (is_mat(grades)) {
        let r = rep(0, grades[0].length);
        return r.map((_, i) => prb(get_col(grades, i)));
    }
    else {
        let n0 = 0;
        let n1 = 0;
        for (let g of grades) {
            if (g <= 0) n0++;
            else n1++;
        }
        return n1 / (n0 + n1);
    }
}

/**
 * Find the RPB-I for the matrix
 * @param {number[]|number[][]} grades 
 * @param {number[]} total
 * @param {number} sd 
 * @returns 
 */
export function rpb(grades = [[0]], total = [], sd = 0) {
    if (is_mat(grades)) {
        let r = rep(0, grades[0].length);
        let sums = total.length ? total : row_sum(grades);
        let sds = sd ? sd : Math.sqrt(variance(sums, false));
        return r.map((_, i) => rpb(get_col(grades, i), sums, sds));
    }
    else {
        let m0 = 0;
        let n0 = 0;
        let m1 = 0;
        let n1 = 0;
        for (let g of grades) {
            if (g <= 0) {
                m0 += g;
                n0++;
            }
            else {
                m1 += g;
                n1++;
            }
        }
        return (m1 - m0) / sd * Math.sqrt(n0 * n1 / (n0 + n1) / (n0 + n1));
    }
}
//#endregion

//#region Geometry
export function farthest_from(x = [0], s = [0]) {
    let d = x.map(xi => s.reduce((m, si) => Math.min(m, Math.abs(si - xi)), Number.MAX_VALUE));
    return x[arg_max(d)];
}


export function dist_to_object(p = { x: 0, y: 0 }, object = { type: "none" }) {
    if (starts_with(object.type, ["line"])) return dist_from_point_to_line([p.x, p.y], [object.x0, object.y0], [object.x1, object.y1]);
    else return -1;
}

/**
 * Convert {x: 0, y: 0} format to [x, y] format
 * @param {any} p Point in any format
 * @param {number} d Dimension
 * @param {boolean} fast Whether to assume standard names
 * @param {string[]} names Names for x, y ... 
 * @returns {number[]}
 */
export function pt_to_vec(p, d = 2, fast = true, names = ["x", "y", "z", "w"]) {
    if (is_vec(p)) return p;
    else if (fast) {
        if (d == 2) return [p.x, p.y];
        else return [p.x, p.y, p.z];
    }
    else {
        let pt = [];
        for (let i = 0; i < d; i++) pt.push(p[names[i]]);
        return pt;
    }
}

/**
 * Convert [{x: 0, y: 0}] format to [[x, y]] format
 * @param {any} p Points in any format
 * @param {number} d Dimension
 * @param {boolean} fast Whether to assume standard names
 * @param {string[]} names Names for x, y ... 
 * @returns {number[][]}
 */
export function pts_to_mat(p, d = 2, fast = true, names = ["x", "y", "z", "w"]) {
    if (is_mat(p)) return p;
    else return p.map(pi => pt_to_vec(pi, d, fast, names));
}

/**
 * Convert [{x_min: 0, x_max: 0, y_min: 0, y_max: 0, ...}] to [[x_min, x_max], [y_min, y_max], ...]
 * @param {any} p Box
 * @param {number} d Dimension
 * @param {boolean} fast Whether to assume standard names
 * @param {string[][]} names Names for x_min, x_max, ... 
 * @returns {number[][]}
 */
export function bounding_box_to_mat(p, d = 2, fast = true, names = [["x_min", "x_max"], ["y_min", "y_max"], ["z_min", "z_max"]]) {
    if (is_mat(p)) return p;
    else if (fast) {
        if (d == 2) return [[p.x_min, p.x_max], [p.y_min, p.y_max]];
        else return [[p.x_min, p.x_max], [p.y_min, p.y_max], [p.z_min, p.z_max]];
    }
    else {
        let pt = [];
        for (let i = 0; i < d; i++) pt.push([p[names[i][0]], p[names[i][1]]]);
        return pt;
    }
}

/**
 * Bounding box in the format [[x_min, x_max], [y_min, y_max], ...]
 * @param {any} p List of points 
 * @returns {number[][]}
 */
export function polygon_bounding_box(p) {
    let q = pts_to_mat(p);
    return ext_by_col(q);
}

/**
 * Check if a point is in bounding box
 * @param {any} p Point
 * @param {any} box Box
 * @returns {boolean}
 */
export function is_in_bounding_box(p, box) {
    let pt = pt_to_vec(p);
    let bx = bounding_box_to_mat(box);
    return pt.reduce((s, pi, i) => s && is_between(pi, bx[i][0], bx[i][1]), true);
}

/**
 * Check if a point is in a polygon in 2D
 * @param {number[]} pt Point 
 * @param {number[][]} pl Polygon
 * @returns {boolean}
 */
export function is_pt_in_polygon(pt = [0, 0], pl = [[0, 0]], bx = ext_by_col(pl)) {
    if (!is_between(pt[0], bx[0][0], bx[0][1])) return false;
    if (!is_between(pt[1], bx[1][0], bx[1][1])) return false;
    let ii = false;
    let n = pl.length;
    let j = 0;
    for (let i = 0; i < n; i++) {
        j = (i - 1 + n) % n;
        if ((pl[i][1] >= pt[1]) != (pl[j][1] >= pt[1]) && (pt[0] - pl[i][0] <= (pl[j][0] - pl[i][0]) * (pt[1] - pl[i][1]) / (pl[j][1] - pl[i][1]))) ii = !ii;
    }
    return ii;
}

/**
 * Check if a point p is in an ellipse with center x radii r
 * @param {number[]} pt Point
 * @param {number[]} x Center
 * @param {number|number[]} r Radius
 * @returns {boolean}
 */
export function is_pt_in_ellipse(pt = [0, 0], x = [0, 0], r = [0, 0]) {
    let rr = is_vec(r) ? r : rep(r, x.length);
    let sum = pt.reduce((s, pi, i) => s + (pi - x[i]) * (pi - x[i]) / (rr[i] * rr[i]), 0);
    return sum <= 1;
}

/**
 * Projection of p into ellipse with center x radii r
 * @param {number[]} pt Point
 * @param {number[]} x Center
 * @param {number|number[]} r Radius 
 */
export function proj_to_ellipse(pt = [0, 0], x = [0, 0], r = [0, 0]) {
    if (is_pt_in_ellipse(pt, x, r)) return pt;
    let rr = is_vec(r) ? r : rep(r, x.length);
    let t = 1 / Math.sqrt(rr.reduce((s, ri, i) => s + (x[i] - pt[i]) * (x[i] - pt[i]) / (ri * ri), 0));
    return vec_add(pt, x, t, 1 - t);
}

/**
 * Projection of pt onto the direction of u
 * @param {number[]} pt The point
 * @param {number[]} u The direction
 * @returns {number[]}
 */
export function proj(pt = [0, 0], u = [0, 0]) {
    if (norm_sq(u) == 0) return pt;
    let v = unit_vec(u);
    return vec_mul(v, vec_dot(pt, v));
}

/**
 * Projection of p into l
 * @param {number[]} pt Point 
 * @param {number[][]} pl Polygon
 * @param {boolean} inn Whether to check if inside
 * @returns {number[]}
 */
export function proj_to_polygon(pt = [0, 0], pl = [[0, 0]], inn = true) {
    if (inn && is_pt_in_polygon(pt, pl)) return pt;
    let pj = pl[0];
    let dj = dist_sq(pt, pl[0]);
    let mp = pj;
    let mi = 0;
    let md = dj;
    let n = pl.length;
    for (let i = 1; i < n; i++) {
        dj = dist_sq(pt, pl[i]);
        if (dj < md) {
            mi = i;
            md = dj;
        }
    }
    mp = pl[mi];
    for (let i = mi - 1; i < mi + 1; i++) {
        pj = closest_point_on_line(pt, pl[(i + n) % n], pl[(i + 1) % n], true);
        dj = dist_sq(pt, pj);
        if (dj < md) {
            mp = pj;
            md = dj;
        }
    }
    return mp;
}

export function poly_to_lines(p = [], closed = false, param = {}) {
    let list = [];
    for (let i = 0; i < p.length - 1; i++) list.push({ type: "line", x0: p[i][0], y0: p[i][1], z0: p[i][2], x1: p[i + 1][0], y1: p[i + 1][1], z1: p[i + 1][2], ...param });
    if (closed) list.push({ type: "line", x0: p[p.length - 1][0], y0: p[p.length - 1][1], z0: p[p.length - 1][2], x1: p[0][0], y1: p[0][1], z1: p[0][2], ...param });
    return list;
}

export function short_dir(x0 = [0, 0], x1 = [1, 1], unit = 1, end = false) {
    let u = unit_vec(vec_add(x1, x0, 1, -1), unit);
    if (norm(u) == 0) u = unit_vec(rep(1, x0.length), unit);
    if (end) return vec_add(x1, u, 1, -1);
    else return vec_add(x0, u);
}

export function short_arrow(obj = {}, unit = 1, end = false) {
    let pt = short_dir([obj.x0, obj.y0, obj.z0 || 0], [obj.x1, obj.y1, obj.z1 || 0], unit, end);
    if (end) {
        obj.x0 = pt[0];
        obj.y0 = pt[1];
        obj.z0 = pt[2];
    }
    else {
        obj.x1 = pt[0];
        obj.y1 = pt[1];
        obj.z1 = pt[2];
    }
}

// Two Teacher Project
export function tt_data(type, n, d, dx, dy) {
    let x = [];
    if (type == "normal") {
        x = rand_norm(0, 1 / 6, n, d);
        if (d == 1) x = x.map(xi => [xi[0], 0]);
        else x = x.map(xi => [xi[0] + 0.5, xi[1] + 0.5])
    }
    else if (type == "uniform") {
        x = rand(0, 1, n, d);
        if (d == 1) x = x.map(xi => [xi[0], 0]);
    }
    else if (type == "circle") {
        x = rand(0, 2 * Math.PI, n);
        x = x.map(xi => [(Math.cos(xi) + 1) * 0.5, (Math.sin(xi) + 1) * 0.5]);
    }
    else if (type == "ring") {
        x = seq(0, 2 * Math.PI, 0, n);
        x = x.map(xi => [(Math.cos(xi) + 1) * 0.5, (Math.sin(xi) + 1) * 0.5]);
    }
    else if (type == "grid") {
        let m1 = Math.floor(Math.sqrt((n / (dx[1] - dx[0]) * (dy[1] - dy[0]))));
        let m2 = Math.floor(n / m1);
        x = rep(0, n, d);
        for (let i = 0; i < m1; i++) {
            for (let j = 0; j < m2; j++) x[i * m2 + j] = [i / (m1 - 1), j / (m2 - 1)];
        }
    }
    else if (type == "class") {
        let x = rand_norm(0, 1, Math.floor(n / 2));
        let y = rand_norm(1, 1, Math.ceil(n / 2));
        return [...x.map(xi => [0, xi]), ...y.map(yi => [1, yi])];
    }
    else if (type == "discrete") {
        let v = str_to_vec((get_str("@dp").trim() || "0,1,2,3,4,5"), false, ",");
        let x = rand_int(0, v.length - 1, Math.floor(n / 2));
        let y = rand_int(0, v.length - 1, Math.ceil(n / 2));
        for (let i = 0; i < v.length; i++) {
            x[i] = i;
            y[i] = i;
        }
        return [...x.map(xi => [0, v[xi]]), ...y.map(yi => [1, v[yi]])];
    }
    else if (type == "line") {
        x = rand_norm(0, 1, n);
        return x.map(xi => [xi, xi + rand_norm(0, 0.1)]);
    }
    else x = rand(-1, 1, n, d);
    return x.map(xi => [xi[0] * (dx[1] - dx[0]) + dx[0], xi[1] * (dy[1] - dy[0]) + dy[0]]);
}

export function tt_est(type, x, a1, a2, x0, w0, sig) {
    let data = (a1.length && a2.length) ? [...get_i(x, a1), ...get_i(x, a2)] : x;
    if (type == "mean") return vec_add(center(data), x0, 1 - w0, w0);
    else if (type == "threshold") {
        let within = [];
        let ttn = data.length;
        for (let i = 0; i < ttn / 2; i++) {
            if (dist_sq(data[i], x0) < sig[0]) within.push(data[i]);
        }
        for (let i = ttn / 2; i < ttn; i++) {
            if (dist_sq(data[i], x0) < sig[1]) within.push(data[i]);
        }
        if (within.length) return vec_add(center(within), x0, 1 - w0, w0);
        else return x0;
    }
    else if (type == "Gaussian") {
        let ttn = data.length;
        let cs = rep(0, ttn);
        let ttc = 0;
        for (let i = 0; i < ttn / 2; i++) {
            cs[i] = Math.exp(-dist_sq(data[i], x0) / (2 * sig[0]));
            ttc += cs[i];
        }
        for (let i = ttn / 2; i < ttn; i++) {
            cs[i] = Math.exp(-dist_sq(data[i], x0) / (2 * sig[1]));
            ttc += cs[i];
        }
        let ws = cs.map(csi => csi / ttc);
        return vec_add(center(data, ws), x0, 1 - w0, w0);
    }
    else if (type == "regression" || type == "slope") {
        let y = get_col(data, 0);
        let x = get_col(data, 1);
        let r = regress(y, x, type == "regression");
        return r;
    }
    else if (type == "product") {
        let r = data.reduce((s, d) => s + d[0] * d[1], 0);
        return [0, r];
    }
    else if (type == "bandit") {
        let x = get_col(data, 1);
        let y = get_col(data, 0);
        let b = Math.min(...x);
        let k = 2;
        let m = class_mean(x, y, k);
        let n = rep(0, k).map((ni, i) => count_equal(y, i));
        let c = get_num("@sp", 0);
        for (let i = 0; i < m.length; i++) m[i] = Math.max(m[i] - (n[i] ? c / Math.sqrt(n[i]) : (m[i] - b)), b);
        return m;
    }
    else if (type == "classify") {
        let m = class_mean(get_col(data, 1), get_col(data, 0), 2);
        return [0.5, 0.5 * (m[1] + m[0])];
    }
    else return x[0];
}

export function tt_atk(type, mu, v) {
    if (type == "difference") return vec_mul([-1, 1], mu[1] - mu[0]);
    else if (type == "bandit") {
        let z = (get_num("tp", 0) == 0 ? 1 : -1);
        if (mu[0] > mu[1]) z = 1;
        else if (mu[1] > mu[0]) z = -1;
        return [z, -z];
    }
    else if (is_mat(v)) return v.map(vi => tt_atk(type, mu, vi));
    else {
        if (type == "direction") return vec_dot(v, mu);
        else if (type == "point") return -dist_sq(v, mu);
    }
}

export function two_atk_va_page() {
    let xi = get_vec("@xi", [-0.5, 0.5], true);
    xi.sort();
    let n = xi.length;
    let nx = get_num("@nx", 100);
    let a = get_num("@aa", -1);
    let b = get_num("@bb", 1);
    let obj = [];
    let cs = color_wheel(xi.length);
    let rr = 0.01;
    obj.push({ type: "line", x0: 0, y0: 0, x1: 1, y1: 0, c0: "black" });
    obj.push({ type: "rect", x0: 0, y0: -rr, x1: 1, y1: rr, c0: "white" });
    for (let i = 0; i < n; i++) obj.push({ type: "pt", val: xi[i], x: (xi[i] - a) / (b - a), y: 0, r: rr, color: cs[i] });
    let fun = function (o, p) {
        let pts = get_object_by_type(o, "pt", false);
        let cir = find_obj_inside(p[0], pts, true, "cir");
        let ln = get_object_by_type(o, "line", true);
        if (cir) {
            cir.xc = p[p.length - 1].x;
            cir.val = round((cir.xc - ln.x0) / (ln.x1 - ln.x0) * (b - a) + a, 2);
        }
        let list = pts.map(pt => pt.val);
        list.sort();
        set_str(vec_to_str_line(list), "xi");
        two_atk_va_page();
    }
    set_state("custom", "pts", fun);
    two_paint("@pts", obj);
    let dab = (b - a) / nx;
    let z = rep(0, n, nx, nx);
    let color = rep(0, nx, nx);
    let da = (x1, x2) => Math.abs(x1 - x2);
    let ds = (x1, x2) => (x1 - x2) * (x1 - x2);
    let dist = get_str("@dist", "a").startsWith("a") ? da : ds;
    let sz = (x1, x2, t1) => dist(x1, t1) < dist(x2, t1) ? 0 : 1;
    let ss = (x1, x2, t1) => log_it(dist(x1, t1) - dist(x2, t1));
    let sig = get_str("@rep", "z").startsWith("z") ? sz : ss;
    for (let i = 0; i < nx; i++) {
        let x = a + (i + 0.5) * dab;
        for (let j = 0; j < nx; j++) {
            let y = a + (j + 0.5) * dab;
            for (let k = 0; k < n; k++) {
                z[k][i][j] = sig(x, y, xi[k]);
                color[i][j] += (z[k][i][j] >= 0.5 ? 1 : 0);
            }
        }
    }
    let mat = mat_to_heat_map(color, [], { color: color_seq("white", "black", xi.length + 1) });
    two_paint("@pref", mat);
    let nt = get_num("@nt", 100);
    let dt = (b - a) / nt;
    let ll = rep(0, nt);
    let tt = rep(0, nt);
    let mt = -Number.NEGATIVE_INFINITY;
    for (let t = 0; t < nt; t++) {
        tt[t] = a + (t + 0.5) * dt;
        for (let i = 0; i < nx; i++) {
            let x = a + (i + 0.5) * dab;
            for (let j = 0; j < nx; j++) {
                let y = a + (j + 0.5) * dab;
                for (let k = 0; k < n; k++) {
                    ll[t] += Math.log(log_it(dist(x, tt[t]) - dist(y, tt[t]))) * z[k][i][j] * dt;
                    ll[t] += Math.log(log_it(dist(y, tt[t]) - dist(x, tt[t]))) * (1 - z[k][i][j]) * dt;
                }
            }
        }
        mt = Math.max(mt, ll[t]);
    }
    let at = arg_max(ll, true);
    let al = get_i(tt, at);
    let like = mat_to_line_plot(tt, ll, { color: "black" });
    two_paint("@like", like);
    set_str(round(mean(xi), 2), "avg");
    set_str(round(al, 2), "theta");
}

export function two_atk_dsc_page(t = 1, ti, n, k, d, v, x, na, a, td, ta, tv, ge, gx, gy, x0, w0, sig) {
    let pt_size = get_num("@size", 3);
    if (t >= 0) {
        let ct = get_num("@t") || 1;
        let cn = get_num("@n") || 25; // N
        let ck = get_num("@k") || 2; // K
        let cd = get_num("@d") || 2; // 1, 2
        let cv = str_to_mat_line(get_str("@v") || "1, 0\n-1, 0", true);
        let dx = str_to_vec(get_str("@x") || "-1, 1", true);
        let dy = str_to_vec(get_str("@y") || "-1, 1", true);
        let cx = [];
        let cna = choose(cn, ck);
        let ca = list_comb(cn, ck);
        let ctd = get_str("@td") || "uniform"; // norm, uni, reg, class
        let cta = get_str("@ta") || "point"; // dir, pt
        let ctv = get_str("@tv") || "mean"; // reg, mean
        let cge = get_str("@ge") || "none";
        let cx0 = get_vec("@x0", [0, 0], true);
        let cw0 = get_num("@w0", 0);
        let csg = get_vec("@sig0", [0, 0], true);
        if (csg.length == 0) csg = [1, 1];
        else if (csg.length == 1) csg = [csg[0], csg[0]];
        let check = [];
        let cr = ["red", "blue"];
        for (let i = 0; i < ct; i++) {
            cx = tt_data(ctd, cn, cd, dx, dy);
            check.push(two_atk_dsc_page(-1, i, cn, ck, cd, cv, cx, cna, ca, ctd, cta, ctv, cge, dx, dy, cx0, cw0, csg));
        }
        let viz = [];
        if (cd == 1) {
            check = check.map(ci => ci[0]);
            viz = mat_to_bar_chart(hist(check, 10));
        }
        else {
            viz.push({ type: "rect", c0: "lightgrey", x0: dx[0], y0: dy[0], x1: dx[1], y1: dy[1] });
            viz.push(...mat_to_points(check, [], { color: "green", sp: "*", dx0: get_size("pt") * pt_size * 4 }));
            viz.push(...mat_to_points([[0, 0]], [], { color: "green", sp: ["O"], bf: true }));
            let arw = cv.map((vi, i) => ({ type: "line", x0: 0, y0: 0, x1: vi[0], y1: vi[1], color: cr[i], arrow: "->", t0: 3 }));
            if (cta == "point") arw.forEach(ari => short_arrow(ari, 0.25, true));
            viz.push(...arw);
            let arz = { type: "line", x0: 0, y0: 0, x1: cx0[0], y1: cx0[1], color: "green", arrow: "->", t0: 3 };
            short_arrow(arz, 0.25, true);
            if (cw0 || ctv == "threshold" || ctv == "Gaussian") viz.push(arz);
            if (ctv == "threshold" || ctv == "Gaussian") viz.push(...csg.map(si => ({ type: "cir", x: cx0[0], y: cx0[1], r: Math.sqrt(si), c0: "green" })));
        }
        scale_to_canvas(viz, "viz");
        two_paint("viz", viz);
        if (cd == 1) set_str(vec_to_str_line(check), "output");
        else set_str(mat_to_str_line(check, 4), "output");
        return check[0];
    }
    else {
        let g = rep(0, na, na);
        let mu = [0, 0];
        for (let ai = 0; ai < na; ai++) {
            for (let aj = 0; aj < na; aj++) {
                mu = tt_est(tv, x, a[ai], a[aj], x0, w0, sig);
                g[ai][aj] = tt_atk(ta, mu, v);
            }
        }
        let ne = pure_nash_two(g);
        let eqm = list_nash(ne, a, a);
        let res = [0, 0];
        let display = get_boo("@dom");
        let plot = [];
        let ct = mu;
        let mns = [-1, -1];
        let mxs = [1, 1];
        plot.push({ type: "rect", c0: "lightgray", x0: gx[0], y0: gy[0], x1: gx[1], y1: gy[1] });
        if (ti == 0) {
            let crd = ["lightpink", "lightblue"];
            let dom = list_dominated(g, false);
            let da = rep(0, x.length);
            let db = rep(0, x.length);
            mns = col_min(x);
            mxs = col_max(x);
            for (let i = 0; i < dom[0].length; i++) {
                for (let j = 0; j < a[0].length; j++) da[a[dom[0][i]][j]] = 1;
            }
            for (let i = 0; i < dom[1].length; i++) {
                for (let j = 0; j < a[0].length; j++) db[a[dom[1][i]][j]] = 1;
            }
            ct = tt_est(tv, x, 0, 0, x0, w0, sig);
            plot.push(...mat_to_points(x, [], { color: "black", sp: "sq", dx0: get_size("pt") * pt_size }));
            if (display) {
                let al = [];
                let bl = [];
                if (da.length) plot.push(...mat_to_points(get_i(x, which(da, 1)), [], { color: crd[0], sp: "X", bf: true, dx0: get_size("pt") * pt_size }));
                if (db.length) plot.push(...mat_to_points(get_i(x, which(db, 1)), [], { color: crd[1], sp: "O", bf: true, dx0: get_size("pt") * pt_size }));
                if (tv == "regression" || tv == "slope" || tv == "product") plot.push(ab_to_line(ct[1], ct[0], mns[0], mns[1], mxs[0], mxs[1], { color: "black" }));
                if (ge != "" && ge != "none") {
                    if (ge == "direction") {
                        al = x.map(xi => vec_dot(xi, v[0]));
                        bl = x.map(xi => vec_dot(xi, v[1]));
                    }
                    else if (ge == "product") {
                        al = x.map(xi => xi[0] * xi[1]);
                        bl = x.map(xi => -xi[0] * xi[1]);
                    }
                    else if (ge == "quotient") {
                        al = x.map(xi => xi[0] / xi[1]);
                        bl = x.map(xi => xi[1] / xi[0]);
                    }
                    sort(al, true);
                    sort(bl, true);
                    if (ge == "direction") {
                        for (let i = 0; i < n; i++) plot.push({ type: "fun", x0: mns[0], x1: mxs[0], y0: mns[1], y1: mxs[1], fx: z => al[i][0] * al[i][1] / z, fy: z => bl[i][0] * bl[i][1] / z });
                    }
                    else if (ge == "product") {
                        for (let i = 0; i < n; i++) plot.push({ type: "fun", x0: mns[0], x1: mxs[0], y0: mns[1], y1: mxs[1], fx: z => al[i][0] * al[i][1] / z, fy: z => bl[i][0] * bl[i][1] / z });
                    }
                    else if (ge == "quotient") {
                        for (let i = 0; i < n; i++) plot.push({ type: "fun", x0: mns[0], x1: mxs[0], y0: mns[1], y1: mxs[1], fx: z => al[i][0] * al[i][1] / z, fy: z => bl[i][0] * bl[i][1] / z });
                    }
                }
            }
        }
        let plots = [];
        let resp = [0, 0];
        set_str(mat_to_str_line(x, 4), "data");
        if (eqm.length > 0) {
            let cr = ["red", "blue"];
            res = tt_est(tv, x, eqm[0][0], eqm[0][1], x0, w0, sig);
            if (ti == 0) {
                if (tv == "regression" || tv == "slope" || tv == "product") plot.push(ab_to_line(res[1], res[0], mns[0], mns[1], mxs[0], mxs[1], { color: "green" }));
                else if (tv == "bandit") plot.push(...mat_to_points([[0.25, res[0]], [0.75, res[1]]], [], { color: "green", sp: "*", bf: true }));
                else if (tv == "classify") plot.push(...mat_to_points([res, ct, [0, 0]], [0, 1, 2], { color: ["green", "black", "black"], sp: ["*", "*", "o"], bf: true }));
                //else plot.push(...mat_to_points([res, ct], [0, 1], { color: ["green", "black"], sp: ["*", "*"], bf: true, dx0: get_size("pt") * pt_size * 4 }));
                if (tv == "regression" || tv == "slope" || tv == "product") plot.push(...v.map((vi, i) => ab_to_line(vi[1], vi[0], mns[0], mns[1], mxs[0], mxs[1], { color: cr[i] })));
                else if (tv == "bandit") plot.push(...mat_to_points([[0.25, ct[0]], [0.75, ct[1]]], [], { color: "black", sp: "*", bf: true }));
                else if (tv == "classify") plot.push();
                else {
                    let arw = v.map((vi, i) => ({ type: "line", x0: 0, y0: 0, x1: vi[0], y1: vi[1], color: cr[i], arrow: "->", t0: 3 }));
                    if (ta == "point") arw.forEach(ari => short_arrow(ari, 0.25, true));
                    plot.push(...arw);
                    let arz = { type: "line", x0: 0, y0: 0, x1: x0[0], y1: x0[1], color: "green", arrow: "->", t0: 3 };
                    short_arrow(arz, 0.25, true);
                    if (w0 || tv == "threshold" || tv == "Gaussian") plot.push(arz);
                    if (tv == "threshold" || tv == "Gaussian") plot.push(...sig.map(si => ({ type: "cir", x: x0[0], y: x0[1], r: Math.sqrt(si), c0: "green" })));
                }
                for (let i = 0; i < Math.min(3, eqm.length); i++) {
                    resp = tt_est(tv, x, eqm[i][0], eqm[i][1], x0, w0, sig);
                    plots.push([...plot.map(pi => Object.assign({}, pi))]);
                    plots[i].push(...mat_to_points([resp, ct], [0, 1], { color: ["green", "black"], sp: ["*", "*"], bf: true, dx0: get_size("pt") * pt_size * 4 }));
                    plots[i].push(...mat_to_points(get_i(x, eqm[i][0]), [], { color: cr[0], sp: "X", bf: true, dx0: get_size("pt") * pt_size * 2 }));
                    plots[i].push(...mat_to_points(get_i(x, eqm[i][1]), [], { color: cr[1], sp: "O", bf: true, dx0: get_size("pt") * pt_size * 2 }));
                }
            }
            let nes = "";
            for (let i = 0; i < eqm.length; i++) nes += mat_to_str(eqm[i], -1, "; ", ", ", "", "", "(", ")") + "\n";
            set_str(nes, "out");
        }
        else if (ti == 0) set_str("No NE", "out");
        if (ti == 0) {
            scale_to_canvas(eqm.length ? plots[0] : plot, "plot");
            two_paint("plot", eqm.length ? plots[0] : plot);
            for (let i = 1; i < 3; i++) {
                if (i < plots.length) {
                    scale_to_canvas(plots[i], "plot" + i);
                    two_paint("plot" + i, plots[i]);
                }
                else two_paint("plot" + i, plot);
            }
        }
        return res;
    }
}

export function two_atk_net_page() {
    let n = get_set_num("@ni", 5);
    let m = get_set_num("@nv", 5);
    let int = get_reset_mat("@int", round(clamp(rand(-1, 1, n, n), 0, 1), 2));
    let wnt = get_reset_mat("@wnt", round(clamp(rand(-1, 1, n, m), 0, 1), 2));
    let vnt = get_reset_mat("@vnt", round(clamp(rand(-1, 1, m, m), 0, 1), 2));
    let unt = get_reset_mat("@unt", round(clamp(rand(-1, 1, m, n), 0, 1), 2));
    let itg = get_reset_vec("@itg", round(rand(0, 1, n), 2));
    let lam = get_set_num("@lam", 1);
    let rho = get_set_num("@rho", 1);
    let it = get_set_num("@it", 1);
    let x = get_reset_vec("ip", itg);
    let y = get_reset_vec("vp", round(rand(0, 1, m)));
    let b = 0;
    let a = 0;
    let xp = [];
    let yp = [];
    for (let t = 0; t < it; t++) {
        for (let i = 0; i < n; i++) {
            b = 0;
            a = 0;
            for (let k = 0; k < n; k++) {
                a += int[i][k] * lam * 2;
                b += int[i][k] * x[k] * lam * 2;
            }
            x[i] = clamp(a ? b / a : 0.5, 0, 1);
        }
        for (let j = 0; j < m; j++) {
            b = 0;
            a = 0;
            for (let i = 0; i < n; i++) {
                a += unt[j][i] * 2;
                b += unt[j][i] * x[i] * 2;
            }
            for (let k = 0; k < m; k++) {
                a += vnt[j][k] * rho * 2;
                b += vnt[j][k] * y[k] * rho * 2;
            }
            y[j] = clamp(a ? b / a : 0.5, 0, 1);
        }
        xp.push(clone(x));
        yp.push(clone(y));
    }
    set_str(vec_to_str_line(x, 4), "ip");
    set_str(vec_to_str_line(y, 4), "vp");
    set_str(mat_to_str_line(xp, 4), "idp");
    set_str(mat_to_str_line(yp, 4), "vdp");
    let pos = [];
    let an = 2 * Math.PI / n;
    let am = 2 * Math.PI / m;
    for (let i = 0; i < n; i++) pos.push([Math.cos(an * i), Math.sin(an * i), 1]);
    for (let i = 0; i < m; i++) pos.push([Math.cos(am * i), Math.sin(am * i), 0]);
    let mat = row_bind(col_bind(int, wnt), col_bind(unt, vnt));
    let fixed = mat_to_digraph(mat, [...itg, ...rep(0.5, m)], mat, pos, true, true, true);
    let graph = mat_to_digraph(mat, [...x, ...y], mat, pos, true, true, true);
    three_paint("opt", [...graph, { type: "cam", x0: 2, y0: 2, z0: 2, x1: 0, y1: 0, z1: 0 }]);
    three_paint("br", [...fixed, { type: "cam", x0: 2, y0: 2, z0: 2, x1: 0, y1: 0, z1: 0 }]);
}

export function two_atk_mech_page() {
    let n = get_num("@nt", 5);
    let mu = get_set_vec("@mu", [0, 0]);
    let sig = get_set_mat("@sig", [[1, 0], [0, 1]]);
    let xi = get_set_mat("@xi", rand(-1, 1, n, 2));
    let ti = get_set_mat("@ti", rand(-1, 1, n, 2));
    let zi = get_set_mat("@zi", rand_bi_norm(mu, sig, n));
    let ni = get_num("@ni", 1);
    let eps = get_num("@eps", 2 / n);
    let or = get_set_vec("@or", seq(0, n - 1, 1));
    if (or.length != n) or = seq(0, n - 1, 1);
    let nd = get_num("@nd", 100);
    let bd = Math.max(mat_bound(xi), mat_bound(ti), mat_bound(zi));
    let grid = flatten(double_seq(-bd, bd, 0, nd, -bd, bd, 0, nd));
    n = Math.min(xi.length, ti.length, zi.length);
    let util = function (xj, x, t, j) {
        let n = x.length;
        let s = col_sum(x);
        let sni = vec_add(s, x[j], 1, -1);
        let vni = vec_mul(sni, 1 / (n - 1));
        let si = vec_add(sni, xj);
        let vi = vec_mul(si, 1 / n);
        let dt = x.map((xi, i) => vec_dot(vec_add(vni, i == j ? xj : xi, 1, -1), unit_vec(vec_add(vni, t[j], 1, -1))));
        let is = arg_max(dt.map(di => Math.abs(di)), false, false);
        let v = vec_add(vi, unit_vec(vec_add(vni, x[is], 1, -1)), 1, Math.max(0, dt[is] * eps));
        return dist(v, t[j]);
    }
    let v = [];
    for (let i = 0; i < ni; i++) {
        for (let j = 0; j < n; j++) {
            let vj = grid.map(gi => util(gi, xi, ti, or[j]));
            let ix = arg_min(vj);
            xi[or[j]] = grid[ix];
            if (or[j] == 0 && i == ni - 1) {
                let ex = ext(vj);
                v = transpose(reshape(scale_to(vj, ex[0], ex[1], 0, 1), nd, nd));
            }
        }
    }
    set_str(mat_to_str_line(xi, 4), "@xi");
    let obj = [];
    let dx = bd / 30;
    let xip = mat_to_points(xi, seq(1, n, 1), { sp: "X", dx0: dx * 2 });
    let tip = mat_to_points(ti, seq(1, n, 1), { sp: "sq", dx0: dx });
    let zip = mat_to_points(zi, seq(1, n, 1), { sp: "cir", dx0: dx });
    obj.push({ type: "rect", x0: -bd, x1: bd, y0: -bd, y1: bd });
    obj.push(...xip, ...tip, ...zip);
    two_paint("opt", obj);
    if (v.length) {
        let pts = [];
        let vf = mat_to_grid(v, { x0: -bd, x1: bd, y0: -bd, y1: bd, color: ["black", "white"] });
        pts.push(...vf);
        pts.push({ type: "rect", x0: -bd, x1: bd, y0: -bd, y1: bd });
        pts.push({ type: "pt", x: xi[0][0], y: xi[0][1], r: dx * 2, sp: "X", c1: "black" });
        pts.push({ type: "pt", x: ti[0][0], y: ti[0][1], r: dx, sp: "sq", c1: "black" });
        pts.push({ type: "pt", x: zi[0][0], y: zi[0][1], r: dx, sp: "cir", c1: "black" });
        two_paint("br", pts);
    }
}

export function two_atk_cts_page() {
    let t1_size = get_num("@t1_size");
    let t2_size = get_num("@t2_size");
    let t1_color = get_str("@t1_color");
    let t2_color = get_str("@t2_color");
    let d_size = get_num("@d_size");
    let d_color = get_str("@d_color");
    let d_pl = get_num("@d_pl");
    let d_grid = get_num("@d_grid");
    let d_iter = get_str("@d_iter");
    let dom = str_to_mat_line(get_str("@vertex"));
    if (dom.length == 0) dom = [[0.5, 0.5, 0.5]];
    if (dom.length == 1) {
        if (dom[0].length == 2) dom[0].push(1);
        if (dom[0].length == 3) dom[0].push(dom[0][2]);
    }
    let cir = dom.length <= 1;
    let t1 = str_to_vec(get_str("@t1"));
    let t2 = str_to_vec(get_str("@t2"));
    let opt = [];
    let br = [];
    let dm = [];
    let dmb = [];
    let ct = cir ? [dom[0][0], dom[0][1]] : [0, 0];
    let rd = cir ? [dom[0][2], dom[0][3]] : [1, 1];
    if (cir) dm = [{ type: "cir", bg: true, x: dom[0][0], y: dom[0][1], dx: 2 * dom[0][2], dy: 2 * dom[0][3], c0: d_color, name: "dom", t0: d_size }];
    else dm = poly_to_lines(dom, true, { c0: d_color, name: "dom", t0: d_size });
    if (cir) dmb = [{ type: "cir", bg: true, x: dom[0][0], y: dom[0][1], dx: 2 * dom[0][2], dy: 2 * dom[0][3], c0: d_color, name: "dom", t0: d_size }];
    else dmb = poly_to_lines(dom, true, { c0: d_color, name: "dom", t0: d_size });
    let p1 = { type: "pt", name: "t1", x: t1[0], y: t1[1], r: 0.01 * t1_size, c1: t1_color };
    let p2 = { type: "pt", name: "t2", x: t2[0], y: t2[1], r: 0.01 * t2_size, c1: t2_color };
    let pb1 = { type: "pt", name: "t1", x: t1[0], y: t1[1], r: 0.01 * t1_size, c1: t1_color };
    let pb2 = { type: "pt", name: "t2", x: t2[0], y: t2[1], r: 0.01 * t2_size, c1: t2_color };
    let ui = function (x1, x2, t) {
        return - dist_sq(vec_add(x1, x2, 0.5, 0.5), t);
    }
    let pn = function (x1, x2, z1, z2) {
        return - 0.25 * norm_sq(x1) - 0.25 * norm_sq(x2) - 2 * vec_dot(vec_add(z1, x2, 1, -0.5), vec_add(z2, x1, 1, -0.5));
    }
    let dui = function (x1, x2, t) {
        return vec_add(vec_add(x1, x2, 0.5, 0.5), t, -1, 1);
    }
    let dpn = function (x1, x2, z1, z2) {
        return [vec_add(x1, vec_add(z1, x2, 1, -0.5), -0.5, 1), vec_add(x2, vec_add(z2, x1, 1, -0.5), -0.5, 1)];
    }
    let g1 = str_to_vec(get_str("@g1"));
    let g2 = str_to_vec(get_str("@g2"));
    let it = get_num("@iter");
    let tor = get_num("@tor");
    let lr = get_num("@lr");
    set_str(round(ui(g1, g2, t1)), "iv1");
    set_str(round(ui(g1, g2, t2)), "iv2");
    set_str(round(pn(g1, g2, t1, t2)), "ipv");
    let dg = [];
    let sea = [];
    for (let i = 0; i < it; i++) {
        dg = dpn(g1, g2, t1, t2);
        g1 = vec_add(g1, dg[0], 1, lr);
        g2 = vec_add(g2, dg[1], 1, lr);
        g1 = cir ? proj_to_ellipse(g1, ct, rd) : proj_to_polygon(g1, dom);
        g2 = cir ? proj_to_ellipse(g2, ct, rd) : proj_to_polygon(g2, dom);
        if (d_iter == "all") {
            sea.push({ type: "pt", bg: true, c1: t1_color, sp: "sq", r: 0.001 * t1_size, x: g1[0], y: g1[1] });
            sea.push({ type: "pt", bg: true, c1: t2_color, sp: "sq", r: 0.001 * t2_size, x: g2[0], y: g2[1] });
        }
    }
    let g1b = str_to_vec(get_str("@g1"));
    let g2b = str_to_vec(get_str("@g2"));
    let gp = g1b;
    let gpp = [g1b, g2b];
    let sq = [];
    let seq = [];
    for (let i = 0; i < it; i++) {
        if (d_iter != "none") {
            seq.push({ type: "pt", bg: true, c1: t1_color, sp: i, r: 0.01 * t1_size, x: g1b[0], y: g1b[1] });
            seq.push({ type: "pt", bg: true, c1: t2_color, sp: i, r: 0.01 * t2_size, x: g2b[0], y: g2b[1] });
        }
        sq.push([...g1b, ...g2b]);
        gp = g1b;
        for (let j = 0; j < it; j++) {
            dg = dui(gp, g2b, t1);
            g1b = vec_add(gp, dg, 1, lr);
            g1b = cir ? proj_to_ellipse(g1b, ct, rd) : proj_to_polygon(g1b, dom);
            if (dist_sq(g1b, gp) < tor * tor) break;
            gp = g1b;
            if (d_iter == "all") seq.push({ type: "pt", bg: true, c1: t1_color, sp: "sq", r: 0.001 * t1_size, x: g1b[0], y: g1b[1] });
        }
        gp = g2b;
        for (let j = 0; j < it; j++) {
            dg = dui(g1b, gp, t2);
            g2b = vec_add(gp, dg, 1, lr);
            g2b = cir ? proj_to_ellipse(g2b, ct, rd) : proj_to_polygon(g2b, dom);
            if (dist_sq(g2b, gp) < tor * tor) break;
            gp = g2b;
            if (d_iter == "all") seq.push({ type: "pt", bg: true, c1: t2_color, sp: "sq", r: 0.001 * t2_size, x: g2b[0], y: g2b[1] });
        }
        if (dist_sq(gpp[0], g1b) < tor * tor && dist_sq(gpp[1], g2b) < tor * tor) break;
        gpp = [g1b, g2b];
    }
    if (d_pl != 0) {
        let mesh = double_seq(0, 1, 0, d_grid, 0, 1, 0, d_grid);
        mesh = transpose_flip_y(mesh);
        let pm = mesh.map(mi => mi.map(mij => pn((d_pl == 1 ? mij : g1), (d_pl == 2 ? mij : g2), t1, t2)));
        pm = scale_to(pm, mat_min(pm), mat_max(pm), 0, 1);
        let go = { type: "grid", bg: true, mat: pm, x0: 0, x1: 1, y0: 0, y1: 1, c0: "", c1: ["white", "black"] };
        let um = mesh.map(mi => mi.map(mij => d_pl == 1 ? ui(mij, g2, t1) : ui(g1, mij, t2)));
        um = scale_to(um, mat_min(um), mat_max(um), 0, 1);
        let gb = { type: "grid", bg: true, mat: um, x0: 0, x1: 1, y0: 0, y1: 1, c0: "", c1: ["white", "black"] };
        opt.push(go);
        br.push(gb);
    }
    set_str(vec_to_str_line(g1, 2), "e1");
    set_str(vec_to_str_line(g2, 2), "e2");
    set_str(vec_to_str_line(vec_add(g1, g2, 0.5, 0.5), 2), "ne");
    set_str(round(ui(g1, g2, t1)), "v1");
    set_str(round(ui(g1, g2, t2)), "v2");
    set_str(round(pn(g1, g2, t1, t2)), "pv");
    set_str(vec_to_str_line(g1b, 2), "be1");
    set_str(vec_to_str_line(g2b, 2), "be2");
    set_str(vec_to_str_line(vec_add(g1b, g2b, 0.5, 0.5), 2), "bne");
    set_str(round(ui(g1b, g2b, t1)), "bv1");
    set_str(round(ui(g1b, g2b, t2)), "bv2");
    set_str(mat_to_str_line(sq, 2), "br_seq");
    opt.push(...dm, p1, p2);
    br.push(...dmb, pb1, pb2);
    opt.push(...sea);
    br.push(...seq);
    opt.push({ type: "pt", name: "g1", x: g1[0], y: g1[1], r: 0.01 * t1_size, c1: t1_color, sp: "sq" });
    opt.push({ type: "pt", name: "g2", x: g2[0], y: g2[1], r: 0.01 * t2_size, c1: t2_color, sp: "sq" });
    opt.push({ type: "pt", bg: true, x: 0.5 * (g1[0] + g2[0]), y: 0.5 * (g1[1] + g2[1]), r: 0.01 * t1_size, c1: t1_color, sp: "X" });
    br.push({ type: "pt", name: "g1", x: g1b[0], y: g1b[1], r: 0.01 * t1_size, c1: t1_color, sp: "sq" });
    br.push({ type: "pt", name: "g2", x: g2b[0], y: g2b[1], r: 0.01 * t2_size, c1: t2_color, sp: "sq" });
    br.push({ type: "pt", bg: true, x: 0.5 * (g1b[0] + g2b[0]), y: 0.5 * (g1b[1] + g2b[1]), r: 0.01 * t2_size, c1: t2_color, sp: "X" });
    scale_to_canvas(opt, "@opt");
    scale_to_canvas(br, "@br");
    let sync = function (obj, moved) {
        if (moved.length) {
            if (moved[0].name == "dom") {
                let ds = get_object_by_value(obj, "name", "dom");
                set_str(mat_to_str_line(ds.map(di => scale_out_canvas([di.x0, di.y0], obj)), 2), "vertex");
            }
            else if (starts_with(moved[0].name, "t")) {
                let p1 = get_object_by_value(obj, "name", "t1", true);
                let p2 = get_object_by_value(obj, "name", "t2", true);
                set_str(vec_to_str_line(scale_out_canvas([p1.x, p1.y], obj), 2), "t1");
                set_str(vec_to_str_line(scale_out_canvas([p2.x, p2.y], obj), 2), "t2");
            }
            else if (starts_with(moved[0].name, "g")) {
                let p1 = get_object_by_value(obj, "name", "g1", true);
                let p2 = get_object_by_value(obj, "name", "g2", true);
                set_str(vec_to_str_line(scale_out_canvas([p1.x, p1.y], obj), 2), "g1");
                set_str(vec_to_str_line(scale_out_canvas([p2.x, p2.y], obj), 2), "g2");
            }
        }
    }
    set_state("move", "@opt", sync);
    set_state("move", "@br", sync);
    two_paint("@opt", opt);
    two_paint("@br", br);
}

/**
 * Generate a regular polygon centered at (x, y) with radius r
 * @param {number} x X
 * @param {number} y Y
 * @param {number} r radius
 * @param {number} n number of edges
 * @param {number} theta starting angle
 * @returns {number[][]}
 */
export function reg_polygon(x = 0, y = 0, r = 1, n = 3, theta = 0) {
    let list = [];
    let t = theta;
    let di = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
        list.push([x + r * Math.cos(t), y + r * Math.sin(t)]);
        t += di;
    }
    return list;
}

export function gen_reg_poly_page() {
    let n = get_num("@n_vertex", 4);
    let [x_min, x_max, y_min, y_max] = ["@x_min", "@x_max", "@y_min", "@y_max"].map(xi => get_num(xi, 0));
    let [x, y] = [0.5 * (x_min + x_max), 0.5 * (y_min + y_max)];
    let r = 0.5 * Math.min(x_max - x_min, y_max - y_min);
    let list = reg_polygon(x, y, r, n);
    set_str(mat_to_str_line(list, 2), "vertex");
}

export function nearest_position(x = 1, x0 = 0, dx = 1) {
    if (dx == 0) return x0;
    else return Math.round((x - x0) * 1.0 / dx) * dx + x0;
}

/**
 * Round an angle to the nearest direction
 * @param {number|number[]|number[][]} a Angle between -180 o 180
 * @param {number} n Number of directions
 * @returns {any}
 */
export function round_to_direction(a = 0, n = 4) {
    if (is_vec(a)) return a.map(ai => round_to_direction(ai, n));
    else {
        let b = mod(a + 180, 360) - 180;
        let da = 360 / n;
        let cur = da / 2;
        let bin = [-cur, cur];
        for (let i = 0; i < n / 2 - 1; i++) {
            cur += da;
            bin.push(cur);
            bin.unshift(-cur);
        }
        return round_to_bin(b, bin, false, 180);
    }
}

/**
 * Find the point along a path that has the furthest distance from the line segment
 * @param {any[]} ps List of points
 * @returns {any}
 */
export function max_distance(ps) {
    let p0 = ps[0];
    let p1 = ps[ps.length - 1];
    let max_dist = -1;
    let i_max = 0;
    for (let i = 0; i < ps.length; i++) {
        let distance = dist_from_point_to_line([ps[i].x, ps[i].y], [p0.x, p0.y], [p1.x, p1.y]);
        if (distance > max_dist) {
            max_dist = distance;
            i_max = i;
        }
    }
    return ps[i_max];
}

/**
 * Bound x by a and b, clamp
 * @param {number|number[]|number[][]} x The number
 * @param {any} a One bound
 * @param {any} b Another bound
 * @param {boolean} fast Assume numbers
 * @returns {any}
 */
export function clamp(x = 0, a = 0, b = 1, fast = false) {
    if (fast) return Math.max(a, Math.min(x, b));
    else if (is_vec(x)) return x.map((xi, i) => clamp(xi, get_i(a, i, 0), get_i(b, i, 0)));
    else return Math.max(Math.min(a, b), Math.min(x, Math.max(a, b)));
}

/**
 * Check if x is between a and b
 * @param {number|number[]} x The number to check
 * @param {number} a One of the bound
 * @param {number} b One of the bound
 * @param {number} tol Tolerance
 * @returns {boolean}
 */
export function is_between(x = 0, a = 0, b = 1, tol = 0) {
    if (a == undefined || b == undefined) return false;
    else if (is_vec(x)) return x.reduce((s, xi) => s && is_between(xi, a, b, tol), true);
    else if (a > b) return x >= b - tol && x <= a + tol;
    else return x >= a - tol && x <= b + tol;
}

/**
 * Check if x is within radius of of y
 * @param {number[]} x The point
 * @param {any} r The radius
 * @param {number[]} y Center
 * @param {number} tol Tolerance
 * @returns {boolean}
 */
export function is_within_radius(x = [], r = 1, y = rep(0, x.length), tol = 0) {
    let sum = 0;
    let ri = 0;
    let dx = 0;
    let n = Math.min(x.length, y.length);
    if (n <= 0) return false;
    for (let i = 0; i < x.length; i++) {
        ri = get_i(r, i) + tol;
        if (ri <= 0) return false;
        dx = x[i] - y[i];
        sum += dx * dx / (ri * ri);
    }
    return sum <= 1;
}

/**
 * Check if x is between a[i] and a[i + 1]
 * @param {number} x The number to check
 * @param {number[]} a The bounds
 * @param {number} tol Tolerance
 * @returns {number}
 */
export function where_between(x = 0, a = [0], tol = 0) {
    if (!a || !a.length) return -1;
    if (x < a[0] - tol) return -1;
    for (let i = 1; i < a.length - 1; i++) {
        if (x < a[i]) return i - 1;
    }
    if (x <= a[a.length - 1] + tol) return a.length - 2;
    if (x > a[a.length - 1] + tol) return a.length - 1;
    return -1;
}


/**
 * Linear Interpolation between p0 and p1
 * @param {number[]|object} p0 First point
 * @param {number[]|object} p1 Second point
 * @param {number} u Fraction
 * @returns {any}
 */
export function lerp(p0 = { x: 0, y: 0 }, p1 = { x: 1, y: 1 }, u = 0.5) {
    if (is_vec(p0) && is_vec(p1)) return vec_add(p0, p1, 1 - u, u);
    else return ({ x: p0.x * (1 - u) + p1.x * u, y: p0.y * (1 - u) + p1.y * u });
}

export function apply_trs(p = [0, 0], trs = [[0, 0], [0, 0], [1, 1]], type = ["t", "r", "s"]) {
    let np = [0, 0];
    let n = Math.min(trs.length, type.length);
    for (let i = 0; i < n; i++) {
        if (type[i] == "t") np = vec_add(np, trs[i]);
        else if (type[i] == "r") np = [np[0] * Math.cos(trs[i][0]) - np[1] * Math.sin(trs[i][0]), np[0] * Math.sin(trs[i][0]) + np[1] * Math.cos(trs[i][0])];
        else if (type[i] == "s") np = vec_mul(np, trs[i]);
    }
    return np;
}

/**
 * Compute Bezier curve value at u in [0, 1]
 * @param {number[][]} list List of control points 
 * @param {number} u Parameter
 * @returns {number[]}
 */
export function bezier_at(list = [], u = 0.5) {
    let n = list.length;
    let next = [];
    for (let i = 0; i < n - 1; i++) next.push(lerp(list[i], list[i + 1], u));
    if (next.length <= 1) return (next[0]);
    else return bezier_at(next, u);
}

export function bezier_split(list = [], u = 0.5, prev = []) {
    let n = list.length;
    let next = [];
    for (let i = 0; i < n - 1; i++) next.push(lerp(list[i], list[i + 1], u));
    if (next.length) {
        prev.push(next);
        bezier_split(next, u, prev);
    }
    return [list, ...prev];
}

export function line_intersection(ax = 0, ay = 1, bx = 0, by = 0, cx = 0, cy = 1, dx = 1, dy = 0) {
    let sx = bx - ax;
    let sy = by - ay;
    let tx = dx - cx;
    let ty = dy - cy;
    let den = - tx * sy + sx * ty;
    let s = (- sy * (ax - cx) + sx * (ay - cy)) / den;
    let t = (tx * (ay - cy) - ty * (ax - cx)) / den;
    return s >= 0 && s <= 1 && t >= 0 && t <= 1;
}

export function intersect_st(x0 = [0, 0], dx0 = [1, 1], x1 = [0, 0], dx1 = [1, 1]) {
    let d = dx0[0] * dx1[1] - dx1[0] * dx0[1];
    if (d == 0) {
        if ((x0[0] - x1[0]) * dx1[1] == (x0[1] - x1[1]) * dx1[0]) {
            if (dx1[0] != 0) return [0, (x0[0] - x1[0]) / dx1[0]];
            else if (dx1[1] != 0) return [0, (x0[1] - x1[1]) / dx1[1]];
            else return [];
        }
        else return [];
    }
    else {
        let s = dx1[0] * x0[1] - dx1[0] * x1[1] - dx1[1] * x0[0] + dx1[1] * x1[0];
        let t = dx0[0] * x0[1] - dx0[0] * x1[1] - dx0[1] * x0[0] + dx0[1] * x1[0];
        return [s / d, t / d];
    }
}

export function seg_intersect_seg(x0 = [0, 0], e0 = [1, 1], x1 = [0, 0], e1 = [1, 1]) {
    let st = intersect_st(x0, vec_add(e0, x0, 1, -1), x1, vec_add(e1, x1, 1, -1));
    if (st.length && is_between(st, 0, 1)) return vec_add(x0, vec_add(e0, x0, 1, -1), 1, st[0]);
    else return [];
}

export function ray_intersect_seg(x0 = [0, 0], d0 = [1, 1], x1 = [0, 0], e1 = [1, 1]) {
    let st = intersect_st(x0, d0, x1, vec_add(e1, x1, 1, -1));
    if (st.length && st[0] >= 0 && is_between(st[1], 0, 1)) return vec_add(x0, d0, 1, st[0]);
    else return [];
}

export function ray_intersect_box(x0 = [0, 0], d0 = [1, 1], x1 = [-1, -1], x2 = [1, 1]) {
    let pt = ray_intersect_seg(x0, d0, [x1[0], x1[1]], [x2[0], x1[1]]);
    if (pt.length && is_between(pt[0], x1[0], x2[0])) return pt;
    pt = ray_intersect_seg(x0, d0, [x1[0], x1[1]], [x1[0], x2[1]]);
    if (pt.length && is_between(pt[1], x1[1], x2[1])) return pt;
    pt = ray_intersect_seg(x0, d0, [x2[0], x1[1]], [x2[0], x2[1]]);
    if (pt.length && is_between(pt[1], x1[1], x2[1])) return pt;
    pt = ray_intersect_seg(x0, d0, [x1[0], x2[1]], [x2[0], x2[1]]);
    if (pt.length && is_between(pt[0], x1[0], x2[0])) return pt;
    return [];
}

export function ray_intersect_circle(x0 = [0, 0], d0 = [1, 1], x1 = [0, 0], r = 1, all = false) {
    let a = d0[0] * d0[0] + d0[1] * d0[1];
    let b = 2 * d0[0] * (x0[0] - x1[0]) + 2 * d0[1] * (x0[1] - x1[1]);
    let c = (x0[0] - x1[0]) * (x0[0] - x1[0]) + (x0[1] - x1[1]) * (x0[1] - x1[1]) - r * r;
    let det = b * b - 4 * a * c;
    if (det < 0) return [];
    else {
        let t1 = (-b - Math.sqrt(det)) / (2 * a);
        let t2 = (-b + Math.sqrt(det)) / (2 * a);
        if (all) {
            let res = [];
            if (t1 >= 0) res.push(vec_add(x0, d0, 1, t1));
            if (t2 >= 0) res.push(vec_add(x0, d0, 1, t2));
            return res;
        }
        else if (t1 < 0 && t2 < 0) return [];
        else if (t1 < 0) return vec_add(x0, d0, 1, t2);
        else return vec_add(x0, d0, 1, t1);
    }
}

export function line_intersect_circle(x0 = [0, 0], d0 = [1, 1], x1 = [0, 0], r = 1, pt = true) {
    let a = d0[0] * d0[0] + d0[1] * d0[1];
    let b = 2 * d0[0] * (x0[0] - x1[0]) + 2 * d0[1] * (x0[1] - x1[1]);
    let c = (x0[0] - x1[0]) * (x0[0] - x1[0]) + (x0[1] - x1[1]) * (x0[1] - x1[1]) - r * r;
    let det = b * b - 4 * a * c;
    if (det < 0) return [];
    else {
        let t1 = (-b - Math.sqrt(det)) / (2 * a);
        let t2 = (-b + Math.sqrt(det)) / (2 * a);
        if (det == 0) {
            if (pt) return [vec_add(x0, d0, 1, t1)];
            else return [t1];
        }
        else {
            if (pt) return [vec_add(x0, d0, 1, t1), vec_add(x0, d0, 1, t2)];
            else return [t1, t2];
        }
    }
}

/**
 * Intersection of two circles
 * @param {number[]} x0 Center of first circle
 * @param {number} r0 Radius of first circle
 * @param {number[]} x1 Center of second circle
 * @param {number} r1 Radius of second circle
 * @returns {number[][]}
 */
export function circle_intersect_circle(x0 = [0, 0], r0 = 1, x1 = [0, 0], r1 = 1) {
    let c = vec_add(x1, x0, 1, -1);
    let d = norm(c);
    if (d > r0 + r1 || d < Math.abs(r0 - r1)) return [];
    else if (d == 0 && r0 == r1) return [];
    else {
        let a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
        let h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
        let e = vec_mul(c, 1 / d);
        let ep = [-e[1], e[0]];
        let p = vec_add(x0, vec_mul(e, a));
        if (h == 0) return [p];
        else return [vec_add(p, ep, 1, h), vec_add(p, ep, 1, -h)];
    }
}

// Geometry, Linear Algebra
/**
 * Compute distance from a point x to plane (w, b)
 * @param {number[]} x The point
 * @param {number[]} w Plane normal
 * @param {number} b Intercept 
 * @param {boolean} signed Whether return signed distance
 * @returns {number}
 */
export function dist_from_point_to_plane(x = [0, 0, 0], w = [0, 0, 0], b = 0, signed = true) {
    let u = unit_vec(w);
    let dist = vec_dot(u, x) + b;
    return signed ? dist : Math.abs(dist);
}

/**
 * Closest point on the line
 * @param {number[]} p The point 
 * @param {number[]} a One point on line
 * @param {number[]} b Anther point on line
 * @param {boolean} seg Whether line is segment
 * @returns {number[]} 
 */
export function closest_point_on_line(p = [], a = [], b = [], seg = false) {
    let n = unit_vec(vec_add(b, a, 1, -1));
    let pj = vec_add(a, n, 1, vec_dot(vec_add(p, a, 1, -1), n));
    if (seg) {
        let t = -1;
        for (let i = 0; i < pj.length; i++) {
            if (a[i] != b[i]) {
                t = (pj[i] - b[i]) / (a[i] - b[i]);
                break;
            }
        }
        if (is_between(t, 0, 1)) return pj;
        else if (dist_sq(p, a) < dist_sq(p, b)) return a;
        else return b;
    }
    else return pj;
}

/**
 * Distance from point on the line
 * @param {number[]} p The point 
 * @param {number[]} a One point on line
 * @param {number[]} b Anther point on line
 * @param {boolean} sgn Whether to have sign
 * @param {boolean} seg Whether to compute distance to seg
 * @returns {number}
 */
export function dist_from_point_to_line(p = [], a = [], b = [], sgn = false, seg = false) {
    let q = closest_point_on_line(p, a, b, seg);
    let m = 1;
    if (sgn) m = -side_of_line(p[0], p[1], a[0], a[1], b[0], b[1]);
    return m * dist(p, q);
}

/**
 * Find the closest point on a circle to a given point
 * @param {number[]} p The point
 * @param {number[]} c The center of the circle
 * @param {number} r The radius of the circle
 * @param {number} n The number of points to sample (for the case when the point is at the center)
 * @returns {number[]}
 */
export function closest_point_on_circle(p = [], c = [], r = 1, n = 1) {
    let v = vec_add(p, c, 1, -1);
    let d = norm(v);
    if (d == 0 && n > 1) return seq(0, 2 * Math.PI, 0, n).map(t => vec_add(c, [r * Math.cos(t), r * Math.sin(t)]));
    else if (d == 0) return vec_add(c, [r, 0]);
    else return vec_add(c, v, 1, r / d);
}

/**
 * Find the closest point on a polygon to a given point
 * @param {number[]} p The point
 * @param {number[][]} poly The vertices of the polygon
 * @returns {number[]}
 */
export function closest_point_on_polygon(p = [], poly = [], seg = true) {
    let min_dist = Infinity;
    let closest = [];
    let d = 0;
    let pt = [];
    for (let i = 0; i < poly.length; i++) {
        if (seg && i > 0) pt = closest_point_on_line(p, poly[i - 1], poly[i], true);
        else pt = poly[i];
        d = dist(p, pt);
        if (d < min_dist) {
            min_dist = d;
            closest = pt;
        }
    }
    return closest;
}

/**
 * This is the (signed) angle between two vectors
 * @param {number[]} x Vector 1
 * @param {number[]} y Vector 2
 * @param {number[]} n Normal
 * @param {boolean} sign Whether to return signed
 */
export function angle_between(x = [0], y = [0], n = cross(x, y), sign = true) {
    let a = 0;
    if (x.length == 2 && y.length == 2) a = Math.atan2(x[0] * y[1] - x[1] * y[0], x[0] * y[0] + x[1] * y[1]);
    else a = Math.atan2(vec_dot(cross(x, y), unit_vec(n)), vec_dot(x, y));
    if (isNaN(a)) a = 0;
    return sign ? a : Math.abs(a);
}

/**
 * Combine two axis angle rotations
 * @param {number[]} x First vector
 * @param {number} a First angle
 * @param {number[]} y Second vector 
 * @param {number} b Second angle 
 * @param {boolean} axis Whether to return axis or angle 
 * @returns {any}
 */
export function combine_axis_angle(x = [], a = 0, y = [], b = 0, axis = true) {
    let ca = Math.cos(0.5 * a);
    let cb = Math.cos(0.5 * b);
    let sa = Math.sin(0.5 * a);
    let sb = Math.sin(0.5 * b);
    if (axis) return vec_add(vec_add(y, x, sb * ca, sa * cb), cross(y, x), 1, sb * sa);
    else return 2 * Math.acos(cb * ca - sb * sa * vec_dot(y, x));
}

/**
 * Rotate a vector given axis angle
 * @param {number[]} x Vector
 * @param {number[]} r Axis
 * @param {number} a Angle
 * @param {boolean} unit r is already unit vector
 * @returns {number[]}
 */
export function rotate_axis_angle(x = [], r = [], a = 0, unit = false) {
    let u = unit ? r : unit_vec(r);
    return vec_add(vec_add(x, cross(u, x), Math.cos(a), Math.sin(a)), u, 1, (1 - Math.cos(a)) * vec_dot(u, x));
}
/**
 * Rotate a vector given angle in 2D
 * @param {number[]} x Vector
 * @param {number} r Angle
 * @returns {number[]}
 */
export function rotate_angle(x = [], r = 0, origin = rep(0, x.length)) {
    let sr = Math.sin(r);
    let cr = Math.cos(r);
    let dx = vec_add(x, origin, 1, -1);
    return vec_add(origin, [cr * dx[0] - sr * dx[1], sr * dx[0] + cr * dx[1]]);
}

/**
 * Find the nearest point on p1 + d1 t from p2 + d2 t
 * @param {number[]} p1 Point on line 1
 * @param {number[]} d1 Point on line 1
 * @param {number[]} p2 Point on line 1
 * @param {number[]} d2 Point on line 1
 */
export function nearest_point_on_line(p1 = [], d1 = [], p2 = [], d2 = []) {
    let n = cross(d2, cross(d1, d2));
    return vec_add(p1, d1, 1, vec_dot(vec_add(p2, p1, 1, -1), n) / vec_dot(d1, n));
}

/**
 * Find the nearest point on w x + b to p
 * @param {number[]} p Point
 * @param {number[]} w Normal
 * @param {number} b Bias
 */
export function nearest_point_to_plane(p = [], w = [], b = 0) {
    let k = (vec_dot(p, w) + b) / norm_sq(w);
    return vec_add(p, w, 1, -k);
}

/**
 * Cross product
 * @param {number[]} x Vector 1
 * @param {number[]} y Vector 2
 * @returns {number[]}
 */
export function cross(x = [], y = []) {
    if (x.length == 3 && y.length == 3) return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    else return [0, 0, 0];
}

export function rad_to_deg(a0 = 0) {
    return a0 / Math.PI * 180.0;
}

export function deg_to_rad(a0 = 0) {
    return a0 / 180.0 * Math.PI;
}

/**
 * Remove the mean from every column
 * @param {number[][]} mat The matrix
 * @param {number} axis Either 0 or 1
 * @returns {number[][]}
 */
export function center_mat(mat = [[0]], axis = 0) {
    if (axis == 0) return center_mat_by_row(mat);
    else return center_mat_by_col(mat);
}

/**
 * Remove the mean from every column
 * @param {number[][]} mat The matrix
 * @returns {number[][]}
 */
export function center_mat_by_row(mat = [[0]]) {
    let m = row_mean(mat);
    return mat.map((mi, i) => mi.map(mij => mij - m[i]));
}

/**
 * Remove the mean from every column
 * @param {number[][]} mat The matrix
 * @returns {number[][]}
 */
export function center_mat_by_col(mat = [[0]]) {
    let m = col_mean(mat);
    return mat.map(mi => mi.map((mij, j) => mij - m[j]));
}

/**
 * Scale vector x from [a, b] to [c, d]
 * @param {number|number[]|number[][]|number[][][]} x The number
 * @param {any} a Old min
 * @param {any} b Old max
 * @param {any} c New min
 * @param {any} d New max
 * @returns {any}
 */
export function scale_to(x = 0, a = 0, b = 1, c = 0, d = 1) {
    if (is_vec(x)) return x.map((xi, i) => scale_to(xi, get_i(a, i, 0), get_i(b, i, 0), get_i(c, i, 0), get_i(d, i, 0)));
    else {
        if (a == b) return x;
        if (a > b) return scale_to(x, b, a, c, d);
        if (c > d) return scale_to(x, a, b, d, c);
        return (x - a) / (b - a) * (d - c) + c;
    }
}

/**
 * Rescale matrix column by column
 * @param {number[][]} x Matrix
 * @param {number[]|number[][]} s Original scale (or combined scales)
 * @param {number[]|number[][]} d New scale
 * @returns {any}
 */
export function scale_mat_by_col(x = [[0]], s = [[0]], d = [[0]]) {
    if (is_mat(s)) {
        if (is_mat(d)) return x.map(xi => xi.map((xij, j) => scale_to(xij, s[j][0], s[j][1], d[j][0], d[j][1])));
        else return x.map(xi => xi.map((xij, j) => scale_to(xij, s[j][0], s[j][1], d[0], d[1])));
    }
    else if (!is_mat(d)) return x.map(xi => xi.map(xij => scale_to(xij, s[0], s[1], d[0], d[1])));
}

/**
 * Rescale matrix by row
 * @param {number[][]} x Vector
 * @param {number[]|number[][]} s Original scale (or combined scales)
 * @param {number[]|number[][]} d New scale
 * @returns {number[][]}
 */
export function scale_mat(x = [[0]], s = [[0]], d = [[0]]) {
    return x.map(xi => scale_vec(xi, s, d));
}

/**
 * Rescale vector
 * @param {number[]} x Vector
 * @param {number[]|number[][]} s Original scale (or combined scales)
 * @param {number[]|number[][]} d New scale
 * @returns {number[]}
 */
export function scale_vec(x = [0], s = [[0]], d = [[0]]) {
    if (is_mat(s)) {
        if (is_mat(d)) return x.map((xi, i) => scale_to(xi, s[i][0], s[i][1], d[i][0], d[i][1]));
        else return x.map((xi, i) => scale_to(xi, s[i][0], s[i][1], d[0], d[1]));
    }
    else if (!is_mat(s)) {
        if (is_vec(s) && s.length) return x.map(xi => scale_to(xi, s[0], s[1], d[0], d[1]));
        else {
            let ex = ext(x);
            return x.map(xi => scale_to(xi, ex[0], ex[1], d[0], d[1]));
        }
    }
    return x;
}

/**
 * Scale length x from [a, b] to [c, d]
 * @param {number|number[]} x The number
 * @param {number} a Old min
 * @param {number} b Old max
 * @param {number} c New min
 * @param {number} d New max
 * @returns {any}
 */
export function scale_length_to(x = 0, a = 0, b = 1, c = 0, d = 1) {
    if (is_vec(x)) return x.map((xi, i) => scale_length_to(xi, get_i(a, i, 0), get_i(b, i, 0), get_i(c, i, 0), get_i(d, i, 0)));
    else {
        if (a == b) return x;
        if (a > b) return scale_to(x, b, a, c, d);
        if (c > d) return scale_to(x, a, b, d, c);
        return x / (b - a) * (d - c);
    }
}

/**
 * Generate (0, 0), (0, 1), (1, 0), (1, 1)
 * @param {number} n Dimensions
 */
export function cube_corner(n = 2) {
    let list = [];
    for (let i = 0; i < Math.pow(2, n); i++) {
        let bin = i.toString(2);
        if (bin.length < n) bin = rep("0", n - bin.length).join("") + bin;
        let set = bin.split("");
        list.push(set.map(s => Number(s)));
    }
    return list;
}

/**
 * 
 * @param {*} w 
 * @param {*} bounds 
 * @param {*} param 
 * @returns {any}
 */
export function w_to_line_bound(w = [0, 0, 0], bounds = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, param = {}) {
    return w_to_line(w, bounds.min_x, bounds.min_y, bounds.max_x, bounds.max_y, param);
}

export function pts_to_line_bound(a = [0, 0], b = [0, 0], bounds = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, param = {}) {
    let det = a[0] * b[1] - a[1] * b[0];
    if (det) return w_to_line_bound([(a[1] - b[1]) / det, (b[0] - a[0]) / det, 1], bounds, param);
    else if (a[0] != b[0]) return w_to_line_bound([(b[1] - a[1]) / (a[0] - b[0]), 1, (a[1] * b[0] - a[0] * b[1]) / (a[0] - b[0])], bounds, param);
    else if (a[1] != b[1]) return w_to_line_bound([1, (b[0] - a[0]) / (a[1] - b[1]), (a[0] * b[1] - a[1] * b[0]) / (a[1] - b[1])], bounds, param);
    else return pts_to_line_bound(a, [a[0] + 1, a[1]], bounds, param);
}

export function w_to_line(w = [0, 0, 0], x0 = -1, y0 = -1, x1 = 1, y1 = 1, param = {}) {
    return abc_to_line(w[0], w[1], w[2], x0, y0, x1, y1, param);
}

export function ab_to_line(a = 0, b = 0, x0 = -1, y0 = -1, x1 = 1, y1 = 1, param = {}) {
    return abc_to_line(a, -1, b, x0, y0, x1, y1, param);
}

export function abc_to_line(a = 0, b = 0, c = 0, x0 = -1, y0 = -1, x1 = 1, y1 = 1, param = {}) {
    if (x0 > x1 || y0 > y1) return abc_to_line(a, b, c, Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1));
    let yx0 = b == 0 ? Number.NEGATIVE_INFINITY : (a * x0 + c) / (-b);
    let xy0 = a == 0 ? Number.NEGATIVE_INFINITY : (b * y0 + c) / (-a);
    let yx1 = b == 0 ? Number.NEGATIVE_INFINITY : (a * x1 + c) / (-b);
    let xy1 = a == 0 ? Number.NEGATIVE_INFINITY : (b * y1 + c) / (-a);
    let list = [];
    if (y0 <= yx0 && y1 >= yx0) list.push(x0, yx0);
    if (y0 <= yx1 && y1 >= yx1) list.push(x1, yx1);
    if (x0 <= xy0 && x1 >= xy0) list.push(xy0, y0);
    if (x0 <= xy1 && x1 >= xy1) list.push(xy1, y1);
    let line = { type: "line", x0: list[0], y0: list[1], x1: list[2], y1: list[3], w: [a, b, c], ...param };
    update_param(line);
    return line;
}
//#endregion

//#region Canvas and THREE

/* TODO
(1) Drag by point (add drag point class)
(2) Draw text with u d l r prefix
(3) Fix drawing to coordinates or line path
(4) Separate mode, pen style, color, etc
(5) Add pages
(6) Fix line to shape (add circle)
(7) Shape fit to grid and rounding
(8) Button class
(9) Text mode
(10) Check inside or intersect a shape
(11) Eraser mode
*/

export function resize_canvas_page(max = "@canvas_height") {
    let mx = Math.max(Math.floor(get_num(max, 50)), 10);
    let cvs = document.getElementsByTagName("canvas");
    for (let c of cvs) max_height_canvas(c, mx);
}

export function max_height_canvas(canvas, max = 50) {
    let ar = canvas.width / canvas.height;
    let mw = Math.floor(max * ar);
    canvas.style.maxHeight = max + "vh";
    canvas.style.maxWidth = mw + "vh";
}

/**
 * Main drawing function
 * @param {string} names The name of the canvas
 * @param {any[]} objects The list of objects
 * @param {any[]} lines The list of raw drawing
 * @returns {any}
 */
export function two_paint(names = "canvas", objects = [], lines = []) {
    let name = field_name(names, false);
    let canvas = get_global("canvas", name);
    if (canvas) {
        let init_scale = get_object_by_type(objects, "scale", true);
        if (!init_scale) scale_to_canvas(objects, name);
        refresh_paint(name, objects, lines, true);
    }
    else {
        canvas = get_elem(name);
        if (canvas) {
            //max_height_canvas(canvas);
            let context = canvas.getContext("2d");
            let state = get_state(name);
            let mouse_down = false;
            let mouse_in = "";
            let mouse_check = starts_with(state, ["viz"]);
            let mouse_line = starts_with(state, ["pen", "auto", "edge", "point", "select", "erase", "line", "sample"]);
            let mouse_start = mouse_line || starts_with(state, ["move", "click", "highlight", "custom"]);
            let mouse_out = true;
            let key_check = starts_with(state, ["pen"]);
            let mouse_track = names == "canvas";
            let bd = { min_x: canvas.width, max_x: 0, min_y: canvas.height, max_y: 0, hid: true };
            let bd_def = { min_x: canvas.width, max_x: 0, min_y: canvas.height, max_y: 0, hid: true };
            let p = { x: 0, y: 0 };
            let txt = "";
            let key = "";
            let range = [[get_num(field_name(names + "_x_min")), get_num(field_name(names + "_x_max"))], [get_num(field_name(names + "_y_min")), get_num(field_name(names + "_y_max"))]];
            let in_bounds = to_bound(range);
            let out_bounds = to_bound([[0, canvas.width], [0, canvas.height]]);
            let line = [];
            let scale = [];
            let mouse_fun = get_func(name + "_mouse");
            let move_fun = get_func(name + "_move");
            let pen_width = get_size("pen");
            let init_scale = get_object_by_type(objects, "scale", true);
            let is_back = get_object_by_type(objects, ["img", "back", "slide"], true);
            if (!init_scale) scale_to_canvas(objects, name, is_back ? 0 : -1);
            context.color = "black";
            context.font = "48px serif";
            context.lineWidth = pen_width;
            fix_page_number(objects, lines, get_str(name + "_page", "", true));
            quick_refresh(context, canvas, objects, lines);
            set_global("canvas", name, canvas);
            set_global("context", name, context);
            set_canvas_lines(name, lines);
            set_canvas_objects(name, objects);
            if (mouse_track) state = "pen";
            if (!starts_with(state, ["non"])) {
                canvas.onmousedown = function (event) {
                    state = get_state(name);
                    mouse_out = false;
                    if (mouse_start) {
                        p = get_mouse(canvas, event);
                        bd = { ...bd_def };
                        bd = update_bound(bd, p);
                        line = [p];
                        mouse_down = true;
                        if (mouse_line) {
                            if (starts_with(state, ["pen", "auto", "edge", "move"]) && !event.shiftKey && !event.ctrlKey && !event.altKey) start_line(context, canvas, p.x, p.y, "black", pen_width);
                            else if (starts_with(state, ["line", "select", "erase"]) || (starts_with(state, "pen") && event.ctrlKey)) start_line(context, canvas, p.x, p.y, "blue", pen_width);
                            else if (starts_with(state, ["point", "sample"]) || (starts_with(state, "pen") && event.shiftKey)) start_line(context, canvas, p.x, p.y, "red", pen_width * 3);
                            else if (starts_with(state, ["highlight"]) || (starts_with(state, "pen") && event.altKey)) start_line(context, canvas, p.x, p.y, "yellow", pen_width * 10);
                        }
                    }
                    if (mouse_track) {
                        range = [[get_num(field_name(names + "_x_min")), get_num(field_name(names + "_x_max"))], [get_num(field_name(names + "_y_min")), get_num(field_name(names + "_y_max"))]];
                        in_bounds = to_bound(range);
                        scale = get_object_by_type(objects, "scale", true);
                        if (scale) {
                            in_bounds = scale.bd0;
                            out_bounds = scale.bd1;
                        }
                    }
                };
                canvas.onmousemove = function (event) {
                    if (mouse_down || mouse_check || mouse_track || key_check) p = get_mouse(canvas, event);
                    if (key_check) txt = "";
                    if (mouse_down) {
                        bd = update_bound(bd, p);
                        line.push(p);
                        if (mouse_line) continue_line(context, canvas, p.x, p.y);
                    }
                    if (mouse_check) {
                        mouse_in = update_viz(context, canvas, objects, lines, p, mouse_in, get_str(name + "_page", "", true));
                    }
                    if (mouse_track) {
                        set_str(round(scale_to(p.x, out_bounds.min_x, out_bounds.max_x, in_bounds.min_x, in_bounds.max_x), 2), names + "_x");
                        set_str(round(scale_to(p.y, out_bounds.min_y, out_bounds.max_y, in_bounds.min_y, in_bounds.max_y), 2), names + "_y");
                    }
                };
                canvas.onmouseup = function (event) {
                    if (mouse_down) {
                        let p = get_mouse(canvas, event);
                        bd = update_bound(bd, p);
                        line.push(bd);
                        if (mouse_line) end_line(context, canvas, p.x, p.y);
                        if (mouse_start) {
                            mouse_fun = get_func(name + "_mouse");
                            move_fun = get_func(name + "_move");
                            let clicked = get_object_by_value(objects, "clk", true);
                            if (clicked.length) {
                                let bo = [line[0].x, line[0].y];
                                let bn = scale_vec(bo, clicked[0].sc1, clicked[0].sc0);
                                let eo = [line[line.length - 1].x, line[line.length - 1].y];
                                let en = scale_vec(eo, clicked[0].sc1, clicked[0].sc0);
                                let scr = get_size("point");
                                let ptr = scale_length_to(scr, ...clicked[0].sc1[0], ...clicked[0].sc0[0]);
                                let move = false;
                                for (let c of clicked) {
                                    if (!move) {
                                        for (let i = 0; i < c.pts.length; i++) {
                                            if (!move && dist_sq(bn, c.pts[i]) < (ptr * (c.rdx || 1)) ** 2) {
                                                move = true;
                                                c.pts[i] = en;
                                            }
                                        }
                                        if (!move && c.ctr.length && dist_sq(bo, c.ctr[0]) < scr ** 2) {
                                            let df = vec_add(en, bn, 1, -1);
                                            for (let pt of c.pts) {
                                                pt[0] += df[0];
                                                pt[1] += df[1];
                                            }
                                            move = true;
                                        }
                                        if (!move && c.ctr.length > 1 && dist_sq(bo, c.ctr[1]) < scr ** 2) {
                                            let ag = angle_between(vec_add(c.ctr[1], c.ctr[0], 1, -1), vec_add(eo, c.ctr[0], 1, -1), [], true);
                                            let mn = center(c.pts);
                                            for (let pt of c.pts) {
                                                let npt = rotate_angle(pt, ag, mn);
                                                pt[0] = npt[0];
                                                pt[1] = npt[1];
                                            }
                                            move = true;
                                        }
                                        for (let i = 0; i < c.ads.length; i++) {
                                            if (!move && dist_sq(bo, c.ads[i]) < scr ** 2) {
                                                move = true;
                                                c.pts.splice(i, 0, en);
                                            }
                                        }
                                    }
                                }
                            }
                            if (starts_with(state, ["auto", "move", "edge"])) {
                                let ups = line_to_nodes(objects, line, state);
                                if (move_fun) move_fun(objects, ups);
                            }
                            else if (starts_with(state, "pen") && !event.shiftKey && !event.ctrlKey && !event.altKey) {
                                if (ends_with(state, "line")) {
                                    let ln = add_one_line(objects, line, state.includes("one"));
                                    update_param_page(name, ln);
                                    objects.push(ln);
                                }
                                else if (is_substring(state, "shape")) {
                                    let lns = line_to_shapes(line, state.substring(state.lastIndexOf("_") + 1));
                                    lns.forEach(ln => update_param_page(name, ln));
                                    objects.push(...lns);
                                }
                                else if (line.length > 5) {
                                    update_param_page(name, line[line.length - 1]);
                                    lines.push(line.map(i => i));
                                }
                            }
                            else if (starts_with(state, "erase") || (starts_with(state, "pen") && event.ctrlKey)) erase_objects(objects, lines, line, state);
                            else if (starts_with(state, "select") || (starts_with(state, "pen") && event.shiftKey)) {
                                let ups = select_objects(objects, lines, line, state);
                                if (move_fun) move_fun(objects, ups);
                            }
                            else if (starts_with(state, "click")) click_objects(objects, line);
                            else if (starts_with(state, "custom") && mouse_fun) mouse_fun(objects, line);
                        }
                        line.length = 0;
                        mouse_down = false;
                        quick_refresh(context, canvas, objects, lines);
                    }
                };
                canvas.onmouseleave = function (event) {
                    if (key_check) mouse_out = true;
                    canvas.onmouseup(event);
                }
                window.onkeydown = function (event) {
                    if (key_check && !mouse_out) {
                        event.preventDefault();
                        let dx = 10;
                        let draw = "";
                        if (p && is_between(p.x, dx, canvas.width - dx) && is_between(p.y, dx, canvas.height - dx)) {
                            key = event.key;
                            if (key == "Backspace") {
                                txt = txt.substring(0, txt.length - 1);
                                draw = txt + "   ";
                            }
                            else if (key == "Delete") {
                                draw = "  ".repeat(txt.length);
                                txt = "";
                            }
                            else if (key == "Enter" && event.shiftKey) {
                                txt += "\n";
                                draw = txt;
                            }
                            else if (key == "Escape" || key == "Enter") {
                                objects.push({ type: "txt", txt: txt, x: p.x, y: p.y, pg: get_str(name + "_page", "", true) });
                                quick_refresh(context, canvas, objects, lines);
                            }
                            else if (key.length == 1) {
                                txt += key;
                                draw = txt;
                            }
                            if (draw) draw_label(context, canvas, display_text(draw), p.x, p.y, {});
                        }
                    }
                }
                sync_touch(canvas);
            }
            let step = get_func(name);
            if (step) {
                let animate = function () {
                    step = get_func(name);
                    step(objects);
                    quick_refresh(context, canvas, objects, lines);
                    requestAnimationFrame(animate);
                };
                animate();
            }
        }
    }
}

/**
 * Main drawing function THREE
 * @param {string} names The name of the canvas
 * @param {any[]} objects The list of objects
 * @returns {any}
 */
export function three_paint(names = "canvas", objects = [], init = "three") {
    let name = field_name(names, false);
    let canvas = get_elem(name);
    let scene = get_global("canvas", name);
    if (scene) refresh_paint(name, objects, [], true);
    else if (canvas) {
        //max_height_canvas(canvas);
        let state = get_state(name, init);
        let renderer = new THREE.WebGLRenderer({ canvas: canvas, preserveDrawingBuffer: true });
        renderer.setClearColor("white");
        scene = new THREE.Scene();
        let camera = new THREE.PerspectiveCamera();
        let light = new THREE.DirectionalLight("white", 1);
        scene.add(light);
        scene.add(new THREE.AmbientLight("white", 0.5));
        let orbitControls = new OrbitControls(camera, renderer.domElement);
        let raycaster = new THREE.Raycaster();
        set_global("canvas", name, -1);
        set_global("context", name, scene);
        set_global("renderer", name, renderer);
        set_global("camera", name, camera);
        set_global("orbit", name, orbitControls);
        set_canvas_lines(name, []);
        set_canvas_objects(name, objects);
        fix_page_number(objects, [], get_str(name + "_page", "", true));
        quick_refresh(scene, -1, objects, []);
        orbitControls.update();
        set_camera(camera, objects, orbitControls);
        renderer.render(scene, camera);
        if (!starts_with(state, ["non"])) {
            let pause = true;
            let mouse_down = false;
            let mouse_check = starts_with(state, ["viz"]);
            let mouse_in;
            canvas.onmousedown = function () {
                pause = false;
                mouse_down = true;
            };
            canvas.onmousemove = function (event) {
                if (mouse_check) {
                    let p = get_mouse(canvas, event, true);
                    let it = ray_cast(p, scene, camera, raycaster, true);
                    mouse_in = update_viz(-1, canvas, objects, it, p, mouse_in, get_str(name + "_page", "", true));
                }
            };
            canvas.onmouseup = function () {
                mouse_down = false;
            };
            canvas.onkeydown = function (event) {
                let key = event.key;
                for (let o of objects) {
                    if (o["key_" + key]) key_three(key, o);
                }
            };
            canvas.onmouseenter = function () {
                pause = false;
            }
            canvas.onmouseleave = function () {
                //pause = true;
            }
            sync_touch(canvas);
            let drags = [];
            for (let o of objects) {
                if (o.drg) drags.push(o);
            }
            if (drags.length) {
                let controls = new DragControls(drags.map(o => o.obj), camera, renderer.domElement);
                controls.addEventListener("dragend", function (event) {
                    let od = event.object.userData;
                    if (od) {
                        let wp = event.object.position.clone();
                        event.object.getWorldPosition(wp);
                        od.xc = wp.z;
                        od.yc = wp.x;
                        od.zc = wp.y;
                        od.x = wp.z;
                        od.y = wp.x;
                        od.z = wp.y;
                        od.up = true;
                    }
                    event.object.parent.position.copy(event.object.position);
                    event.object.position.set(0, 0, 0);
                });
                controls.addEventListener("hoveron", function (event) {
                    orbitControls.enabled = false;
                });
                controls.addEventListener("hoveroff", function (event) {
                    orbitControls.enabled = true;
                });
            }
            let step = get_func(name);
            let time = get_time(true);
            let next = time;
            let frame = 10;
            let animate = function () {
                if (!pause) {
                    if (step) {
                        next = get_time(true);
                        if (next - time > frame) {
                            step = get_func(name);
                            step(objects);
                            quick_refresh(scene, -1, objects);
                            frame = get_num(field_name(name + "_fr"), 10);
                            time = next;
                        }
                    }
                    else quick_update(scene, -1, objects);
                    renderer.render(scene, camera);
                }
                requestAnimationFrame(animate);
            };
            animate();
        }
    }
}

/**
 * Update canvas parameters
 * @param {object} o Objects
 * @returns {any}
 */
export function update_param(o) {
    if (!o.updated) {
        if (Array.isArray(o.x0)) { // Vectorized
            o.y0 = o.x0[1];
            o.z0 = o.x0[2];
            o.x0 = o.x0[0];
        }
        if (Array.isArray(o.x1)) {
            o.y1 = o.x1[1];
            o.z1 = o.x1[2];
            o.x1 = o.x1[0];
        }
        o.x0 = get_num([o.x0, get_i(o.xyz, 0, null)], 0); // Corners
        o.x1 = get_num([o.x1, get_i(o.xyz, 3, null)], 0);
        //if (o.x0 == o.x1 && o.x0 == 0) o.x1 = 1;
        o.y0 = get_num([o.y0, get_i(o.xyz, 1, null)], 0);
        o.y1 = get_num([o.y1, get_i(o.xyz, 4, null)], 0);
        //if (o.y0 == o.y1 && o.y0 == 0) o.y1 = 1;
        o.z0 = get_num([o.z0, get_i(o.xyz, 2, null)], 0);
        o.z1 = get_num([o.z1, get_i(o.xyz, 5, null)], 0);
        //if (o.z0 == o.z1 && o.z0 == 0) o.z1 = 1;
        o.xc = get_num([o.x, o.xc], 0.5 * (o.x0 + o.x1)); // Centers
        o.yc = get_num([o.y, o.yc], 0.5 * (o.y0 + o.y1));
        o.zc = get_num([o.z, o.zc], 0.5 * (o.z0 + o.z1));
        o.dx = get_num([o.dx, o.size], get_num([o.r, o.xr], 0.5 * (o.x1 - o.x0)) * 2); // Sizes
        o.dy = get_num([o.dy, o.size], get_num([o.r, o.yr], 0.5 * (o.y1 - o.y0)) * 2);
        o.dz = get_num([o.dz, o.size], get_num([o.r, o.zr], 0.5 * (o.z1 - o.z0)) * 2);
        o.x0 = o.xc - o.dx * 0.5; // Consistency
        o.x1 = o.xc + o.dx * 0.5;
        o.y0 = o.yc - o.dy * 0.5;
        o.y1 = o.yc + o.dy * 0.5;
        o.z0 = o.zc - o.dz * 0.5;
        o.z1 = o.zc + o.dz * 0.5;
        o.x = o.xc; // Consistency
        o.y = o.yc;
        o.z = o.zc;
        o.sx = get_num([o.sx], 1); // Scales (temp)
        o.sy = get_num([o.sy], 1);
        o.sz = get_num([o.sz], 1);
        o.wsx = []; // Scale (temp, list)
        o.wsy = [];
        o.wsz = [];
        o.dsa = get_num([o.expand, o.ds], 0); // Scale speed
        o.l = get_num(Math.sqrt(o.dx * o.dx + o.dy * o.dy + o.dz * o.dz), 1); // Diagonal
        o.a0 = get_num([o.a0, o.ang0], 0); // Curve angle || Sector angle
        o.a1 = get_num([o.a1, o.ang1], Math.PI * 2);
        o.a = get_num([o.a, o.ang], o.a1 - o.a0);
        o.c0s = first_vec([o.stroke, o.c0, o.col, o.color], ""); // Stroke color
        o.c0 = String(o.c0s[0]);
        o.c1s = first_vec([o.fill, o.c1, o.col, o.color], ""); // Fill color
        o.c1 = String(o.c1s[0]);
        if (o.c0 == "" && o.c1 == "") o.c0 = "black";
        o.t0 = get_num([o.thick, o.lwd, o.t0], 0.01); // Line width
        o.t1 = get_num([o.thick, o.lwd, o.t1], 0.01);
        o.dx0 = get_num([o.dx0, o.r0], 0); // Node size
        o.dx1 = get_num([o.dx1, o.r1], 0);
        o.dy0 = get_num([o.dy0, o.r0], 0);
        o.dy1 = get_num([o.dy1, o.r1], 0);
        o.tx = get_num([o.tx], 0); // Translations (temp)
        o.ty = get_num([o.ty], 0);
        o.tz = get_num([o.tz], 0);
        o.wtx = []; // Translation (temp, list)
        o.wty = [];
        o.wtz = [];
        o.dta = get_num([o.speed, o.v, o.dt], 0.1); // Transition speed
        o.rt0 = get_num([o.rt0, o.rot, o.theta], 0); // Rotations
        o.rt1 = get_num([o.rt1, o.rot, o.theta], 0); // Rotations (temp)
        o.wr1 = []; // Rotation (temp, list)
        o.dra = get_num([o.spin, o.dr], 0.1); // Rotation speed
        o.rx = get_num([o.rx, get_i(o.r_xyz, 0, null)], 0); // Rotation axis
        o.ry = get_num([o.ry, get_i(o.r_xyz, 1, null)], 0);
        o.rz = get_num([o.rz, get_i(o.r_xyz, 2, null)], 0);
        o.txs = first_vec([o.str, o.txt, o.text], ""); // Text
        o.txt = String(o.txs[0]);
        o.sps = first_vec([o.sp, o.shape, o.sym, o.symbol], ""); // Shape
        o.sp = String(o.sps[0]);
        o.tls = first_vec([o.tlt, o.tool, o.tooltip], ""); // Tool tips
        o.tlt = String(o.tls[0]);
        if (o.key_was) {
            o.key_w = "tnz";
            o.key_a = "tnx";
            o.key_s = "tpz";
            o.key_d = "tpx";
        }
        if (o.key_qe) {
            o.key_q = "rcc";
            o.key_e = "rc";
        }
        o.sel = false; // Whether it's selected
        o.vis = false; // Whether it's invisible on page
        o.hid = false; // Whether to hide
        o.bg = o.bg || false; // Whether this is background
        o.pg = get_str([o.pg], ""); // Page number
        o.in = get_str([o.in], starts_with(o.type, ["cir", "disc"]) ? "circle" : "box"); // Check inside
        o.ar = get_str([o.ar, o.arrow], ""); // Arrow, "" or "->" or "<-" or "<->"
        if (o.ar == "true") o.ar = "->";
        o.clk = o.clk || o.click || false; // Click function
        o.drg = o.drg || o.drag || false; // Drag function
        o.vp0 = [o.x0, o.y0, o.z0]; // Vectorize everything
        o.vp1 = [o.x1, o.y1, o.z1];
        o.vp = [o.x, o.y, o.z];
        o.up = true; // Whether to redraw in three
        o.updated = true;
    }
}

/**
 * Hide objects on the incorrect page
 * @param {object[]} objects Objects
 * @param {any[]} lines Lines
 * @param {string} page Page number
 */
export function fix_page_number(objects = [], lines = [], page = "") {
    if (page) {
        for (let o of objects) {
            if (o.pg && o.pg != page) o.vis = true;
            else o.vis = false;
        }
        let last = {};
        for (let l of lines) {
            last = l[l.length - 1];
            if (last.pg && last.pg != page) last.vis = true;
            else last.vis = false;
        }
    }
}

/**
 * Update the object based on text fields
 * @param {string} name Object name 
 * @param {object} o Could be empty
 */
export function update_param_page(name = "", o = {}) {
    o.t0 = get_num(field_join([name, "thick"]), 2, false, true);
    o.c0 = get_str(field_join([name, "color"]), "", true);
    o.c1 = get_str(field_join([name, "fill"]), "", true);
    o.ar = get_str(field_join([name, "arrow"]), "", true);
    o.pg = get_str(field_join([name, "page"]), "", true);
    o.hid = false;
    o.vis = false;
    let style = get_str(field_join([name, "line"]), "", true);
    if (style == "dash") o.sp = "-";
    else if (style == "dot") o.sp = ".";
}

/**
 * Main drawing function
 * @param {any} ctx The context
 * @param {any} cvs The canvas or -1 for THREE
 * @param {object} o The list of objects
 * @returns {any}
 */
export function draw_object(ctx, cvs, o = {}) {
    update_param(o);
    if (!o.vis && !o.hid) {
        if (cvs != -1) {
            if (starts_with(o.type, ["cir", "disc"])) draw_circle(ctx, cvs, o.xc, o.yc, o.dx * 0.5, o.dy * 0.5, o);
            else if (starts_with(o.type, ["rect"])) draw_rectangle(ctx, cvs, o.x0, o.y0, o.x1, o.y1, o);
            else if (starts_with(o.type, ["tri"])) draw_triangle(ctx, cvs, o.x0, o.y0, o.x1, o.y1, o.x2, o.y2, o);
            else if (starts_with(o.type, ["line", "ln"])) draw_line_offset(ctx, cvs, o.x0, o.y0, o.x1, o.y1, 0, 0, o);
            // TODO: new style with controls
            else if (starts_with(o.type, ["poly"])) draw_polygon(ctx, cvs, o);
            else if (starts_with(o.type, ["icon"])) draw_icon(ctx, cvs, o);
            else if (starts_with(o.type, ["arrow"])) draw_arrow(ctx, cvs, o);
            else if (starts_with(o.type, ["ring"])) draw_ring(ctx, cvs, o);
            // Old stuff
            else if (starts_with(o.type, ["curve"])) draw_curve(ctx, cvs, o.x0, o.y0, o.a0, o.a1, o.x1, o.y1, o);
            else if (starts_with(o.type, ["quad"])) draw_quad_curve(ctx, cvs, o.x0, o.y0, o.x1, o.y1, o.x2, o.y2, o);
            else if (starts_with(o.type, ["cubic"])) draw_cube_curve(ctx, cvs, o.x0, o.y0, o.x1, o.y1, o.x2, o.y2, o.x3, o.y3, o);
            else if (starts_with(o.type, ["text", "txt", "label"])) draw_text(ctx, cvs, o.txt || o.name, o.xc, o.yc, o);
            else if (starts_with(o.type, ["point", "pt", "dot", "sq"])) draw_point(ctx, cvs, o.xc, o.yc, o.dx * 0.5, o);
            else if (starts_with(o.type, ["msg", "mess"])) draw_message(ctx, cvs, o.txt, o);
            else if (starts_with(o.type, ["axis", "axes"])) draw_axis(ctx, cvs, o);
            else if (starts_with(o.type, ["grid"])) draw_grid(ctx, cvs, o.x0, o.y0, o.x1, o.y1, n_row(o.mat), n_col(o.mat), o);
            else if (starts_with(o.type, ["img", "back", "slide"])) draw_image(ctx, cvs, o.x0, o.y0, o.x1, o.y1, o.img, o);
            else if (starts_with(o.type, ["node"])) draw_node(ctx, cvs, o);
            else if (starts_with(o.type, ["edge"])) draw_edge(ctx, cvs, o);
        }
        else {
            if (!o.obj || o.up) {
                if (starts_with(o.type, ["point", "pt", "dot"])) draw_point_three(ctx, cvs, o.sp, o.x, o.y, o.z, o.dx, o);
                else if (starts_with(o.type, ["tri", "face"])) draw_triangle_three(ctx, cvs, o.x0, o.y0, o.z0, o.x1, o.y1, o.z1, o.x2, o.y2, o.z2, o);
                else if (starts_with(o.type, ["cube", "box"])) draw_cube(ctx, cvs, o.x0, o.y0, o.z0, o.x1, o.y1, o.z1, o);
                else if (starts_with(o.type, ["plane"])) draw_plane(ctx, cvs, o.wx || 0, o.wy || 0, o.wz || 0, o.b, o.sx, o.sy, o);
                else if (starts_with(o.type, ["line", "ln", "tube", "cylinder"])) draw_tube(ctx, cvs, o.x0, o.y0, o.z0, o.x1, o.y1, o.z1, o);
                else if (starts_with(o.type, ["text", "txt", "label"])) draw_label_three(ctx, cvs, o.txt, o.xc, o.yc, o.zc, o.dz || 1, o);
                else if (starts_with(o.type, ["sphere"])) draw_sphere(ctx, cvs, o.x, o.y, o.z, 0.5 * o.dx, 0.5 * o.dy, 0.5 * o.dz, o);
                else if (starts_with(o.type, ["cone"])) draw_cone(ctx, cvs, o.x, o.y, o.z, o.r, o.h, o); // TODO make sure this is correct
                else if (starts_with(o.type, ["regular"])) draw_regular(ctx, cvs, o.x, o.y, o.z, o.r, o.n, o);
                else if (starts_with(o.type, ["axis", "axes"])) draw_axes(ctx, cvs, o);
                else if (starts_with(o.type, ["car"])) draw_car(ctx, cvs, o.x, o.y, o.z, o.dx, o.dy, o.dz, o);
                else if (starts_with(o.type, ["node"])) draw_node_three(ctx, cvs, o);
                else if (starts_with(o.type, ["edge"])) draw_edge_three(ctx, cvs, o);
                else if (starts_with(o.type, ["batch", "inst"])) draw_batch(ctx, cvs, o);
            }
        }
    }
}

/**
 * Start a line, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {string} c0 The stroke color
 * @param {number} t0 The width
 * @returns {any}
 */
export function start_line(ctx, cvs, x0 = 0, y0 = 0, c0 = "", t0 = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cvs.height - y0);
    if (c0) ctx.strokeStyle = c0;
    if (t0) ctx.lineWidth = t0;
}

/**
 * Continue a line, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the middle point
 * @param {number} y0 The y value of the middle point
 * @returns {any}
 */
export function continue_line(ctx, cvs, x0 = 0, y0 = 0) {
    ctx.lineTo(x0, cvs.height - y0);
    ctx.stroke();
}

/**
 * End a line, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the last point
 * @param {number} y0 The y value of the last point
 * @returns {any}
 */
export function end_line(ctx, cvs, x0 = 0, y0 = 0) {
    ctx.lineTo(x0, cvs.height - y0);
    ctx.stroke();
    ctx.restore();
}

/**
 * Draw polyline, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {any} lines The lines
 */
export function draw_polyline(ctx, cvs, lines = []) {
    let last = lines.length ? lines[lines.length - 1] : 0;
    if (last && !last.vis && !last.hid) {
        ctx.save();
        ctx.fillStyle = last.c1 || "";
        ctx.strokeStyle = last.c0 || "black";
        ctx.lineWidth = last.t0 || get_size("pen");
        start_line(ctx, cvs, lines[0].x, lines[0].y);
        for (let i = 1; i < lines.length - 1; i++) continue_line(ctx, cvs, lines[i].x, lines[i].y);
        end_line(ctx, cvs, lines[lines.length - 1].x, lines[lines.length - 1].y);
        ctx.restore();
    }
}

/**
 * Draw a circle, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the center
 * @param {number} y0 The y value of the center
 * @param {number} rx The radius
 * @param {number} ry The radius
 * @param {object} param The item
 * @returns {any}
 */
export function draw_circle(ctx, cvs, x0 = 0, y0 = 0, rx = 1, ry = rx, param = { c0: "black", c1: "", t0: 1 }) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x0, cvs.height - y0, rx, (ry <= 0 ? rx : ry), 0, 0, 2 * Math.PI);
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.c1) {
        ctx.fillStyle = param.c1;
        ctx.fill();
    }
    if (param.c0) {
        ctx.strokeStyle = param.c0;
        ctx.stroke();
    }
    ctx.restore();
}

/**
 * Draw a triangle, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {number} x1 The x value of the second point
 * @param {number} y1 The y value of the second point
 * @param {number} x2 The x value of the third point
 * @param {number} y2 The y value of the third point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_triangle(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, x2 = 0, y2 = 1, param = { c0: "", c1: "", t0: 1 }) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cvs.height - y0);
    ctx.lineTo(x1, cvs.height - y1);
    ctx.lineTo(x2, cvs.height - y2);
    ctx.closePath();
    ctx.lineJoin = "round";
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.c1) {
        ctx.fillStyle = param.c1;
        ctx.fill();
    }
    if (param.c0) {
        ctx.strokeStyle = param.c0;
        ctx.stroke();
    }
    ctx.restore();
}

/**
 * Draw a rectangle, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the top left point
 * @param {number} y0 The y value of the top left point
 * @param {number} x1 The x value of the bottom right point
 * @param {number} y1 The y value of the bottom right point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_rectangle(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, param = { c0: "", c1: "", t0: 1 }) {
    ctx.save();
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    ctx.translate(0.5 * (x0 + x1), 0.5 * (y0 + y1));
    ctx.rotate(param.rt0 || param.rc);
    ctx.translate(-0.5 * (x0 + x1), -0.5 * (y0 + y1));
    if (param.c1) {
        ctx.fillStyle = param.c1;
        ctx.fillRect(x0, cvs.height - y0, x1 - x0, y0 - y1);
    }
    if (param.c0) {
        ctx.strokeStyle = param.c0;
        ctx.strokeRect(x0, cvs.height - y0, x1 - x0, y0 - y1);
    }
    ctx.restore();
}

/**
 * Draw a text, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {string|string[]} s The string
 * @param {number} x0 The x value of the center
 * @param {number} y0 The y value of the center
 * @param {object} param The item
 * @returns {any}
 */
export function draw_text(ctx, cvs, s = "", x0 = 0, y0 = 0, param = { dx: 20, c0: "" }) {
    let sl = [];
    if (is_vec(s)) sl = s;
    else if (String(s).includes("\n")) sl = s.split("\n");
    else sl = [String(s)];
    sl = sl.map(to_display_txt);
    let n = sl.length;
    let size = min_above_zero([param.dx / approx_font_width(String(sl[0])), param.dy], 0, 20);
    if (size * n > cvs.height) {
        n = Math.floor(cvs.height / size) - 2;
        sl[n - 1] = "...";
    }
    ctx.save();
    ctx.font = (param.bf ? "bold " : "") + Math.max(size, 1) + "px Arial";
    ctx.strokeStyle = param.c0 || param.c1 || "black";
    ctx.fillStyle = param.c0 || param.c1 || "black";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(x0, cvs.height - y0);
    ctx.rotate(param.rt0 || param.rc);
    for (let i = 0; i < n; i++) ctx.fillText(sl[i], 0, (i - Math.floor(n / 2)) * size);
    ctx.restore();
}

/**
 * Draw a line, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {number} x1 The x value of the second point
 * @param {number} y1 The y value of the second point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_line(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, param = { c0: "", t0: get_size("pen") }) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cvs.height - y0);
    ctx.lineTo(x1, cvs.height - y1);
    if (param.c0) ctx.strokeStyle = param.c0;
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.sp == "-") ctx.setLineDash([10, 10]);
    else if (param.sp == ".") ctx.setLineDash([2, 2]);
    else ctx.setLineDash([]);
    ctx.stroke();
    ctx.restore();
    return [{ x: x0, y: y0 }, { x: x1, y: y1 }];
}

/**
 * Draw a line r0 away from (x0, y0) and r1 away from (x1, y1)
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {number} x1 The x value of the second point
 * @param {number} y1 The y value of the second point
 * @param {number} r0 The offset value of the first point
 * @param {number} r1 The offset value of the second point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_line_offset(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, r0 = 0, r1 = 0, param = { ar: "", ar0: get_size("arrow"), c0: "", t0: 1 }) {
    let tx0 = x0;
    let ty0 = y0;
    let tx1 = x1;
    let ty1 = y1;
    if (r0 != 0 || r1 != 0) {
        let dx = x0 - x1;
        let dy = y1 - y0;
        let len = dist([x0, y0], [x1, y1]);
        tx0 = x0 - dx * r0 / len;
        ty0 = y0 + dy * r0 / len;
        tx1 = x1 + dx * r1 / len;
        ty1 = y1 - dy * r1 / len;
    }
    if (param.ar.includes("<-")) draw_arrow_head(ctx, cvs, tx1, ty1, tx0, ty0, param);
    if (param.ar.includes("->")) draw_arrow_head(ctx, cvs, tx0, ty0, tx1, ty1, param);
    return draw_line(ctx, cvs, tx0, ty0, tx1, ty1, param);
}

/**
 * Draw a quad curve through all points, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {number} x1 The x value of the second point
 * @param {number} y1 The y value of the second point
 * @param {number} x2 The x value of the third point
 * @param {number} y2 The y value of the third point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_quad_curve(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, x2 = 2, y2 = 2, param = { c0: "", t0: 1 }) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cvs.height - y0);
    let quad = [];
    if (param.control) quad = [[x0, y0], [x1, y1], [x2, y2]];
    else quad = point_to_quad([[x0, y0], [x1, y1], [x2, y2]]);
    let [cx, cy] = [quad[1][0], quad[1][1]];
    ctx.quadraticCurveTo(cx, cvs.height - cy, x2, cvs.height - y2);
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.c0) ctx.strokeStyle = param.c0;
    ctx.stroke();
    ctx.restore();
    return [{ x: x0, y: y0 }, { x: cx, y: cvs.height - cy }, { x: x2, y: y2 }];
}

/**
 * Compute the quadratic Bezier curve that passes through the points
 * @param {number[][]} pt The points
 * @returns {number[][]}
 */
export function point_to_quad(pt = [[0, 0]]) {
    let [x0, y0, x1, y1, x2, y2] = [pt[0][0], pt[0][1], pt[1][0], pt[1][1], pt[2][0], pt[2][1]];
    let d1 = dist([x0, y0], [x1, y1]);
    let d2 = dist([x1, y1], [x2, y2]);
    let t = d1 / (d1 + d2);
    let cx = (x1 - (1 - t) * (1 - t) * x0 - t * t * x2) / (2 * t * (1 - t));
    let cy = (y1 - (1 - t) * (1 - t) * y0 - t * t * y2) / (2 * t * (1 - t));
    return [[x0, y0], [cx, cy], [x2, y2]];
}

/**
 * Draw a quad curve through all points, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the first point
 * @param {number} y0 The y value of the first point
 * @param {number} x1 The x value of the second point
 * @param {number} y1 The y value of the second point
 * @param {number} x2 The x value of the third point
 * @param {number} y2 The y value of the third point 
 * @param {number} x3 The x value of the fourth point
 * @param {number} y3 The y value of the fourth point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_cube_curve(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, x2 = 2, y2 = 2, x3 = 3, y3 = 3, param = { c0: "", c1: "", t0: 1 }) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cvs.height - y0);
    let cubic = [];
    if (param.control) cubic = [[x0, y0], [x1, y1], [x2, y2], [x3, y3]];
    else cubic = point_to_cubic([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]);
    let [cx1, cy1, cx2, cy2] = [cubic[1][0], cubic[1][1], cubic[2][0], cubic[2][1]];
    ctx.bezierCurveTo(cx1, cvs.height - cy1, cx2, cvs.height - cy2, x3, cvs.height - y3);
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.c0) ctx.strokeStyle = param.c0;
    ctx.stroke();
    ctx.restore();
    return [{ x: x0, y: y0 }, { x: cx1, y: cvs.height - cy1 }, { x: cx2, y: cvs.height - cy2 }, { x: x3, y: y3 }];
}

/**
 * Draw an image, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the starting point
 * @param {number} y0 The y value of the starting point
 * @param {number} x1 The x value of the ending point
 * @param {number} y1 The y value of the ending point
 * @param {any} img The image link
 * @param {object} o The item
 * @returns {any}
 */
export function draw_image(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, img = "", o) {
    ctx.save();
    if (img) ctx.drawImage(img, Math.min(x0, x1), cvs.height - Math.max(y0, y1), Math.abs(x0 - x1), Math.abs(y0 - y1));
    ctx.restore();
}

/**
 * Compute the cubic Bezier curve that passes through the points
 * @param {number[][]} pt The points
 * @returns {number[][]}
 */
export function point_to_cubic(pt = [[0, 0]]) {
    let [x0, y0, x1, y1, x2, y2, x3, y3] = [pt[0][0], pt[0][1], pt[1][0], pt[1][1], pt[2][0], pt[2][1], pt[3][0], pt[3][1]];
    let d1 = dist([x0, y0], [x1, y1]);
    let d2 = dist([x1, y1], [x2, y2]);
    let d3 = dist([x2, y2], [x3, y3]);
    let t1 = d1 / (d1 + d2 + d3);
    let t2 = (d1 + d2) / (d1 + d2 + d3);
    let b0t1 = (1 - t1) * (1 - t1) * (1 - t1);
    let b1t1 = t1 * (1 - t1) * (1 - t1) * 3;
    let b2t1 = t1 * t1 * (1 - t1) * 3;
    let b3t1 = t1 * t1 * t1;
    let b0t2 = (1 - t2) * (1 - t2) * (1 - t2);
    let b1t2 = t2 * (1 - t2) * (1 - t2) * 3;
    let b2t2 = t2 * t2 * (1 - t2) * 3;
    let b3t2 = t2 * t2 * t2;
    let aa1 = b1t1;
    let bb1 = b2t1;
    let cc1 = x1 - x0 * b0t1 - x3 * b3t1;
    let dd1 = b1t2;
    let ee1 = b2t2;
    let ff1 = x2 - x0 * b0t2 - x3 * b3t2;
    let aa2 = b1t1;
    let bb2 = b2t1;
    let cc2 = y1 - y0 * b0t1 - y3 * b3t1;
    let dd2 = b1t2;
    let ee2 = b2t2;
    let ff2 = y2 - y0 * b0t2 - y3 * b3t2;
    let cx2 = (cc1 - aa1 / dd1 * ff1) / (bb1 - aa1 * ee1 / dd1);
    let cx1 = (cc1 - bb1 * cx2) / aa1;
    let cy2 = (cc2 - aa2 / dd2 * ff2) / (bb2 - aa2 * ee2 / dd2);
    let cy1 = (cc2 - bb2 * cy2) / aa2;
    return [[x0, y0], [cx1, cy1], [cx2, cy2], [x1, y1]];
}


/**
 * Draw curve from (x0, y0) to (x1, y1) with angle out a0, angle in a1, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the starting point
 * @param {number} y0 The y value of the starting point
 * @param {number} s0 The scale of the first angle
 * @param {number} a0 The angle going out of the starting point in degrees
 * @param {number} s1 The scale of the second angle
 * @param {number} a1 The angle going in to the ending point in degrees
 * @param {number} x1 The x value of the ending point
 * @param {number} y1 The y value of the ending point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_scaled_curve(ctx, cvs, x0 = 0, y0 = 0, a0 = 45, s0 = -1, a1 = 225, s1 = -1, x1 = 1, y1 = 1, param = { c0: "", t0: 1 }) {
    if (s0 <= 0 || s1 <= 0) return draw_curve(ctx, cvs, x0, y0, a0, a1, x1, y1, param);
    else if (cvs instanceof HTMLCanvasElement) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x0, cvs.height - y0);
        let ang0 = deg_to_rad(a0);
        let ang1 = deg_to_rad(a1);
        let cx1 = x0 + s0 * Math.cos(ang0);
        let cy1 = cvs.height - y0 - s0 * Math.sin(ang0);
        let cx2 = x1 + s1 * Math.cos(ang1);
        let cy2 = cvs.height - y1 - s1 * Math.sin(ang1);
        ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, cvs.height - y1);
        if (param.t0 > 1) ctx.lineWidth = param.t0;
        else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
        if (param.c0) ctx.strokeStyle = param.c0;
        ctx.stroke();
        ctx.restore();
        return [{ x: x0, y: y0 }, { x: cx1, y: cvs.height - cy1 }, { x: cx2, y: cvs.height - cy2 }, { x: x1, y: y1 }];
    }
}

export function def_scale(cvs, a = -1, b = 1) {
    if (cvs) return [[0, cvs.width], [0, cvs.height]];
    else return [[a, b], [a, b]];
}

/**
 * Set the style of the context
 * @param {any} ctx The context of the canvas
 * @param {object} param The item
 * @returns {any}
 */
export function set_style(ctx, param, text = "") {
    if (param.t0 > 1) ctx.lineWidth = param.t0;
    else if (param.t0 > 0) ctx.linWidth = param.t0 * get_size("pen");
    if (param.c0) {
        ctx.strokeStyle = param.c0;
        if (!text) ctx.stroke();
    }
    if (param.c1) {
        ctx.fillStyle = param.c1;
        if (!text) ctx.fill();
    }
    if (text) {
        let app = approx_font_width(text);
        let size = min_above_zero([param.dx / app, param.dy], 0, 20);
        ctx.font = (param.bf ? "bold " : "") + Math.max(size, 1) + "px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        param.trx = size * app;
        param.try = size;
    }
}

/**
 * Sync the position based on control points
 * @param {object} param The item
 * @param {number[][]} pts The points
 * @param {number|number[]} size The size 
 */
export function sync_position(param, pts, size = 0) {
    let ext = ext_by_col(pts);
    let sx = 0;
    let sy = 0;
    if (is_vec(size)) {
        sx = size[0];
        sy = size[1];
    }
    else {
        sx = size;
        sy = size;
    }
    param.bd = [[ext[0][0] - sx, ext[0][1] + sx], [ext[1][0] - sy, ext[1][1] + sy]];
    param.x = 0.5 * (ext[0][0] + ext[0][1]);
    param.y = 0.5 * (ext[1][0] + ext[1][1]);
    param.xc = param.x;
    param.yc = param.y;
    //param.dx = ext[1][0] - ext[0][0] + sx * 2;
    //param.dy = ext[1][1] - ext[0][1] + sy * 2;
}

/**
 * Draw the control points
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number[][]} pts The list of control points 
 * @param {number[][]|boolean} ctr The center points
 * @param {number[][]|boolean} ads The addition points
 * @param {object} param The item
 */
export function draw_control(ctx, cvs, pts, ctr, ads, param) {
    ctx.save();
    if (pts.length > 0) {
        if (pts.length > 1) {
            for (let i = 0; i < pts.length; i++) draw_point(ctx, cvs, pts[i][0], pts[i][1], param.ct0 || -1, { c1: "red" });
        }
        if (ctr) {
            let cps = [];
            if (is_mat(ctr)) cps = ctr;
            else {
                cps = [];
                let mean = center(pts);
                cps.push(mean, vec_add(mean, [1, 0], 1, get_size("control")));
                param.ctr = cps;
            }
            for (let i = 0; i < cps.length; i++) {
                draw_point(ctx, cvs, cps[i][0], cps[i][1], param.ct0 || -1, { sp: i == 0 ? "sq" : "cir", c1: "green" });
                if (i > 0) draw_line(ctx, cvs, cps[i - 1][0], cps[i - 1][1], cps[i][0], cps[i][1], { c0: "green", t0: param.ct0 || -1 });
            }
        }
        else param.ctr = [];
        if (ads) {
            let aps = [];
            if (is_mat(ads)) aps = ads;
            else {
                aps = [];
                for (let i = 0; i < pts.length; i++) aps.push(vec_add(pts[(i - 1 + pts.length) % pts.length], pts[i], 0.5, 0.5));
                param.ads = aps;
            }
            for (let i = 0; i < aps.length; i++) draw_point(ctx, cvs, aps[i][0], aps[i][1], param.ct0 || -1, { sp: "+", c1: "blue" });
        }
        else param.ads = [];

    }
    ctx.restore();
}

/**
 * Draw curve from (x0, y0) to (x1, y1) with angle out a0, angle in a1, and circular offset r0 and r1, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {object} param The item
 * @returns {any}
 */
export function draw_polygon(ctx, cvs, param) {
    if (param.pts.length > 0) {
        let pt = scale_mat(param.pts, param.sc0 || def_scale(), param.sc1 || def_scale(cvs));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pt[0][0], cvs.height - pt[0][1]);
        for (let i = 1; i < pt.length; i++) ctx.lineTo(pt[i][0], cvs.height - pt[i][1]);
        if (!param.op) ctx.closePath();
        set_style(ctx, param);
        if (param.clk) draw_control(ctx, cvs, pt, true, true, param);
        if (param.up || !param.bd) sync_position(param, pt, 0);
        ctx.restore();
    }
}

export function draw_icon(ctx, cvs, param) {
    if (param.pts.length > 0) {
        let pt = scale_mat(param.pts, param.sc0 || def_scale(), param.sc1 || def_scale(cvs));
        ctx.save();
        let txt = to_display_txt(param.txt);
        set_style(ctx, param, txt);
        ctx.fillText(txt, pt[0][0], cvs.height - pt[0][1]);
        if (param.clk) draw_control(ctx, cvs, pt, false, false, param);
        if (param.up || !param.bd) sync_position(param, pt, [param.trx, param.try]);
        ctx.restore();
    }
}

export function draw_arrow(ctx, cvs, param) {
    if (param.pts.length > 1) {
        let pt = scale_mat(param.pts, param.sc0 || def_scale(), param.sc1 || def_scale(cvs));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pt[0][0], cvs.height - pt[0][1]);
        ctx.lineTo(pt[1][0], cvs.height - pt[1][1]);
        set_style(ctx, param);
        //if (param.clk) draw_control(ctx, cvs, pt, false, false, param);
        if (param.up || !param.bd) sync_position(param, pt, 0);
        ctx.restore();
    }
}

export function draw_ring(ctx, cvs, param) {
    if (param.pts.length > 1) {
        let pt = scale_mat(param.pts, param.sc0 || def_scale(), param.sc1 || def_scale(cvs));
        ctx.save();
        ctx.beginPath();
        let r = dist(pt[0], pt[1]);
        ctx.arc(pt[0][0], cvs.height - pt[0][1], r, 0, 2 * Math.PI);
        param.c1 = null;
        set_style(ctx, param);
        if (param.clk) draw_control(ctx, cvs, pt, false, false, param);
        if (param.up || !param.bd) sync_position(param, pt, 0);
        ctx.restore();
    }
}

/**
 * Draw curve from (x0, y0) to (x1, y1) with angle out a0, angle in a1, and circular offset r0 and r1, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the starting point
 * @param {number} y0 The y value of the starting point
 * @param {number} a0 The angle going out of the starting point in degrees
 * @param {number} a1 The angle going in to the ending point in degrees
 * @param {number} x1 The x value of the ending point
 * @param {number} y1 The y value of the ending point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_curve(ctx, cvs, x0 = 0, y0 = 0, a0 = 45, a1 = 225, x1 = 1, y1 = 1, param = { ar: "", ar0: get_size("arrow"), c0: "", t0: 1 }) {
    let len = dist([x0, y0], [x1, y1]) * 0.3915;
    let ang0 = deg_to_rad(a0);
    let ang1 = deg_to_rad(a1);
    if (param.ar.includes("<-")) draw_arrow_head(ctx, cvs, x0 + Math.cos(ang0), y0 + Math.sin(ang0), x0, y0, param);
    if (param.ar.includes("->")) draw_arrow_head(ctx, cvs, x1 + Math.cos(ang1), y1 + Math.sin(ang1), x1, y1, param);
    if (len > 0) return draw_scaled_curve(ctx, cvs, x0, y0, a0, len, a1, len, x1, y1, param);
}

/**
 * Draw curve from (x0, y0) to (x1, y1) with angle out a0, angle in a1, and circular offset r0 and r1, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the starting point
 * @param {number} y0 The y value of the starting point
 * @param {number} a0 The angle going out of the starting point in degrees
 * @param {number} a1 The angle going in to the ending point in degrees
 * @param {number} x1 The x value of the ending point
 * @param {number} y1 The y value of the ending point
 * @param {number} dx0 The radius of the node at the starting point
 * @param {number} dx1 The radius of the node at the ending point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_curve_offset(ctx, cvs, x0 = 0, y0 = 0, a0 = 45, a1 = 225, x1 = 1, y1 = 1, dx0 = 0, dx1 = 0, param = { ar: "", ar0: get_size("arrow"), c0: "", t0: 1 }) {
    let ang0 = deg_to_rad(a0);
    let ang1 = deg_to_rad(a1);
    let tx0 = x0 + Math.cos(ang0) * dx0;
    let ty0 = y0 + Math.sin(ang0) * dx0;
    let tx1 = x1 + Math.cos(ang1) * dx1;
    let ty1 = y1 + Math.sin(ang1) * dx1;
    if (param.ar.includes("<-")) draw_arrow_head(ctx, cvs, tx0 + Math.cos(ang0), ty0 + Math.sin(ang0), tx0, ty0, param);
    if (param.ar.includes("->")) draw_arrow_head(ctx, cvs, tx1 + Math.cos(ang1), ty1 + Math.sin(ang1), tx1, ty1, param);
    if (x0 == x1 && y0 == y1) return draw_scaled_curve(ctx, cvs, tx0, ty0, a0, dx0 * 2, a1, dx1 * 2, tx1, ty1, param);
    else return draw_curve(ctx, cvs, tx0, ty0, a0, a1, tx1, ty1, param);
}

/**
 * Draw an arrow with tangent from (x0, y0) to (x1, y1), non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 The x value of the starting point
 * @param {number} y0 The y value of the starting point
 * @param {number} x1 The x value of the ending point
 * @param {number} y1 The y value of the ending point
 * @param {object} param The item
 * @returns {any}
 */
export function draw_arrow_head(ctx, cvs, x0 = 0, y0 = 0, x1 = 1, y1 = 1, param = { ar0: get_size("arrow"), c0: "", t0: 1 }) {
    let d0p = get_num(param.ar0);
    if (d0p <= 0) d0p = get_size("arrow");
    let dx = x0 - x1;
    let dy = y1 - y0;
    let len = dist([x0, y0], [x1, y1]);
    let ux = dx / len * d0p;
    let uy = dy / len * d0p;
    param.c0 = get_str(param.c0, "black");
    param.c1 = param.c0;
    draw_triangle(ctx, cvs, x1, y1, x1 + ux * 4 + uy, y1 - uy * 4 + ux, x1 + ux * 4 - uy, y1 - uy * 4 - ux, param);
}

/**
 * Draw a grid, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {any} o Object
 */
export function draw_grid(ctx, cvs, x0 = 0, y0 = 0, x1 = 0, y1 = 0, n = 1, m = 1, o) {
    let g = o.mat || zeros([n, m]);
    let f = (o.c1s.length && o.c1s[0]) ? o.c1s : ["white", "black"];
    let rgb = f.map(name => str_to_rgb(name));
    let dj = Math.abs((x1 || 1) - (x0 || 0)) / m;
    let di = Math.abs((y1 || 1) - (y0 || 0)) / n;
    let mj = Math.min((x1 || 1), (x0 || 0));
    let mi = Math.min((y1 || 1), (y0 || 0));
    if (o.sq) {
        dj = Math.min(dj, di);
        di = dj;
        if (x0 < x1) o.x1 = x0 + di * m;
        else o.x0 = x1 + di * m;
        if (y0 < y1) o.y1 = y0 + di * n;
        else o.y0 = y1 + di * n;
    }
    for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
            let ij = get_ij(g, i, j);
            let color = f[0];
            let text = "";
            if (typeof ij == "string") text = ij;
            else if (Number.isInteger(ij)) color = f[ij] || f[0];
            else {
                let mix = ij - Math.floor(ij);
                let rgb_mix = vec_add(rgb[Math.floor(ij)] || rgb[0], rgb[Math.ceil(ij)] || rgb[0], 1 - mix, mix);
                color = join(rgb_mix, ",", "rgb(", ")", 1);
            }
            text = text || get_ij(o.txs, i, j);
            draw_rectangle(ctx, cvs, mj + j * dj, mi + (n - i - 1) * di, mj + (j + 1) * dj, mi + (n - i) * di, { c0: (o.c0 && o.c0 != "-") ? o.c0 : color, c1: color });
            if (text) draw_text(ctx, cvs, text, mj + (j + 0.5) * dj, mi + (n - i - 0.5) * di, { c1: reverse_color(str_to_rgb(color), true), dx: Math.min(di, dj) * 0.5 * 0.75, dy: Math.min(di, dj) * 0.75 });
        }
    }
    draw_text_list(ctx, cvs, o.x_lab, x0, x1, y0 - o.dy0, y0 - o.dy0, { dx: 20 });
    draw_text_list(ctx, cvs, o.y_lab, x0 - o.dx0, x0 - o.dx0, y0, y1, { dx: 20 });
}

/**
 * Draw a list of texts, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {any} o Object
 */
export function draw_text_list(ctx, cvs, text = [], x0 = 0, x1 = 1, y0 = 0, y1 = 1, o = {}) {
    let n = text.length;
    if (n >= 2) {
        let off = (o.cts ? 1 : 0);
        let dx = (x1 - x0) / (n - off);
        let dy = (y1 - y0) / (n - off);
        off = (1 - off) * 0.5;
        let fx = min_above_zero([dx, o.dx0], 0, 20) * 0.75;
        let fy = min_above_zero([dy, o.dy0], 0, 20) * 0.75;
        for (let i = 0; i < n; i++) draw_text(ctx, cvs, text[i], x0 + (i + off) * dx, y0 + (i + off) * dy, { dx: fx, dy: fy });
    }
}

/**
 * Draw a edge, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {any} e Object
 */
export function draw_edge(ctx, cvs, e) {
    let name = get_str(e.name);
    let col = e.col || e.c0 || "black";
    let arrow = e.und ? "" : "->";
    let scale = e.scl || 0.5;
    if (!e.ang) e.ang = 0;
    if (e.sel) col = "red";
    if (e.x0 == e.x1 && e.y0 == e.y1) {
        draw_curve_offset(ctx, cvs, e.x0, e.y0, e.ang + 0.5 * 45, e.ang - 0.5 * 45, e.x1, e.y1, e.dx0, e.dx0, { ar: arrow, c0: col });
        draw_text(ctx, cvs, name, e.x0 + 3 * e.dx0 * Math.cos(deg_to_rad(e.ang)), e.y0 + 3 * e.dx0 * Math.sin(deg_to_rad(e.ang)), { dx: e.tsz || Math.min(e.dx0, e.dx1), c0: col, c1: col });
    }
    else if (e.ang == 0) {
        let angle = Math.atan2(e.y1 - e.y0, e.x1 - e.x0);
        draw_line_offset(ctx, cvs, e.x0, e.y0, e.x1, e.y1, e.dx0, e.dx1, { ar: arrow, c0: col });
        draw_text(ctx, cvs, name, 0.5 * (e.x0 + e.x1) - scale * e.dx0 * Math.sin(angle), 0.5 * (e.y0 + e.y1) + scale * e.dx0 * Math.cos(angle), { dx: e.tsz || Math.min(e.dx0, e.dx1), c0: col, c1: col });
    }
    else {
        let angle = Math.atan2(e.y1 - e.y0, e.x1 - e.x0);
        let angle_deg = rad_to_deg(angle);
        let distance = 0.75 * e.dx0;
        let curve = draw_curve_offset(ctx, cvs, e.x0, e.y0, angle_deg + e.ang, 180 + angle_deg - e.ang, e.x1, e.y1, e.dx0, e.dx1, { ar: arrow, c0: col });
        let mid = bezier_at(curve.map(ci => [ci.x, ci.y]), 0.5);
        draw_text(ctx, cvs, name, mid[0] - distance * Math.sin(angle), mid[1] + distance * Math.cos(angle), { dx: e.tsz || Math.min(e.dx0, e.dx1), c0: col, c1: col });
    }
}

// TODO move nodes still not good
// TODO text size for single character
// TODO sometimes eraser not working
/**
 * Draw a node, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {any} v Object
 */
export function draw_node(ctx, cvs, v) {
    if (v.sel) draw_circle(ctx, cvs, v.xc, v.yc, v.dx * 0.5, -1, { c0: v.c0 || "black", c1: "red" });
    else draw_circle(ctx, cvs, v.xc, v.yc, v.dx * 0.5, -1, { c0: v.c0 || "black", c1: "" });
    draw_text(ctx, cvs, get_str(v.name), v.xc, v.yc, { dx: v.tsz || v.dx * 0.75 });
    if (v.accept) draw_circle(ctx, cvs, v.xc, v.yc, v.dx * 0.5 * (1 - get_size("accept")), -1, { c0: v.c0 || "black", c1: "" });
    if (v.initial !== undefined) {
        let nx = v.xc + Math.cos(deg_to_rad(v.initial)) * v.dx * 0.5 * 3;
        let ny = v.yc + Math.sin(deg_to_rad(v.initial)) * v.dx * 0.5 * 3;
        draw_line_offset(ctx, cvs, nx, ny, v.xc, v.yc, 0, v.dx * 0.5, { ar: "->" });
    }
    if (v.counter) draw_text(ctx, cvs, get_str(v.counter), v.xc + v.dx * 0.5, v.yc + v.dx * 0.5, { dx: v.dx * 0.25, dy: v.dx * 0.25, c0: v.c0 || "black", bf: true });
}

/**
 * Draw a label, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {string} s The string
 * @param {number} x0 The x value of the center
 * @param {number} y0 The y value of the center
 * @param {object} param The item
 * @returns {any}
 */
export function draw_label(ctx, cvs, s = "", x0 = 0, y0 = 0, param = { dx: 20 }) {
    let ratio = approx_font_width(String(s));
    let size = min_above_zero([param.dx / ratio, param.dy], 0, 20);
    let width = size * ratio;
    draw_rectangle(ctx, cvs, x0 - width * 0.5, y0 - size * 0.5, x0 + width * 0.5, y0 + size * 0.5, { c0: param.c0 || "white", c1: param.c1 || "white" });
    draw_text(ctx, cvs, s, x0, y0, param);
}

/**
 * Draw a message, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {string} s The string
 * @param {object} param The item
 * @returns {any}
 */
export function draw_message(ctx, cvs, s = "", param = {}) {
    if (s) {
        draw_rectangle(ctx, cvs, 0, 0, cvs.width, cvs.height, { c1: "rgba(255, 255, 255, 0.75)" });
        draw_text(ctx, cvs, s, cvs.width / 2, cvs.height / 2, param);
    }
}

/**
 * Draw a point, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x The x value of the top left point
 * @param {number} y The y value of the top left point
 * @param {number} r The size
 * @param {object} param The item
 * @returns {any}
 */
export function draw_point(ctx, cvs, x = 0, y = 0, r = 1, param = { c0: "", c1: "", t0: 1 }) {
    let shape = param.sp || "cir";
    let rr = r <= 0 ? get_size("point") : r;
    if (starts_with(shape, ["cir", "disc", "o"])) draw_circle(ctx, cvs, x, y, rr, -1, param);
    else if (starts_with(shape, ["rect", "sq"])) draw_rectangle(ctx, cvs, x - rr, y - rr, x + rr, y + rr, param);
    else draw_text(ctx, cvs, shape, x, y, param);
}

/**
 * Draw an arrow, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {object} param The object
 */
export function draw_axis(ctx, cvs, param) {
    let xm = Math.min(param.x0, param.x1);
    let ym = Math.min(param.y0, param.y1);
    let dxm = Math.min(xm, param.dx0);
    let dym = Math.min(ym, param.dy0);
    if (!param.ar.includes("->")) param.ar = "->";
    if (param.x0 != param.x1) draw_line_offset(ctx, cvs, param.x0, ym, param.x1, ym, 0, 0, param);
    if (param.y0 != param.y1) draw_line_offset(ctx, cvs, xm, param.y0, xm, param.y1, 0, 0, param);
    if (param.x_lab) draw_text_list(ctx, cvs, param.x_lab, param.x0, param.x1, ym - dym * 0.25, ym - dym * 0.25, { dx0: param.dx, dy0: dym * 0.5, cts: param.cts });
    if (param.y_lab) draw_text_list(ctx, cvs, param.y_lab, xm - dxm * 0.25, xm - dxm * 0.25, param.y0, param.y1, { dx0: dxm * 0.5, dy0: param.dy, cts: param.cts });
    if (param.names && param.names.length) {
        let yx = Math.max(param.y0, param.y1);
        draw_text(ctx, cvs, get_i(param.names, 0, ""), param.xc, yx + dym * 0.5, { dx: param.dx, dy: dym });
        draw_text(ctx, cvs, get_i(param.names, 1, ""), param.xc, ym - dym * 0.75, { dx: param.dx, dy: dym * 0.5 });
        draw_text(ctx, cvs, get_i(param.names, 2, ""), xm - dxm * 0.75, param.yc, { dx: param.dy, dy: dxm * 0.5, rc: -Math.PI / 2 });
    }
}

/**
 * Reset an object
 * @param {object} o The object
 * @param {number} x Position x
 * @param {number} y Position y
 * @param {number} z Position z
 * @param {number} rx Rotation axis x
 * @param {number} ry Rotation axis y
 * @param {number} rz Rotation axis z
 * @param {number} r Rotation
 * @param {number} sx Scale x
 * @param {number} sy Scale y
 * @param {number} sz Scale z
 * @param {number} c0 Stroke color
 * @param {number} c1 Fill color
 */
export function reset_object(o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, r = 0, sx = 1, sy = 1, sz = 1, c0 = "", c1 = "") {
    o.obj.position.set(y, z, x);
    if (sx != 0 && sy != 0 && sz != 0) o.obj.scale.set(sy, sz, sx);
    if (r) o.obj.setRotationFromAxisAngle(vec_three([ry, rz, rx], true), r);
    if (o.upc) {
        let main = o.obj.getObjectByName("main");
        if (main && (c1 || c0)) main.material = get_material({ color: c1 || c0 }, {});
        o.upc = false;
    }
    o.up = false;
}

/**
 * Draw a box, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x0 Top left x
 * @param {number} y0 Top left y
 * @param {number} z0 Top left z
 * @param {number} x1 Bottom right x
 * @param {number} y1 Bottom right y
 * @param {number} z1 Bottom right z
 * @param {any} o The object
 * @returns {any}
 */
export function draw_cube(ctx, cvs, x0, y0, z0, x1, y1, z1, o) {
    if (!o.obj) {
        let group = new THREE.Group();
        let geometry = get_three("box");
        let material;
        let recolor = false;
        if (typeof o.text == "string") o.text = rep(o.text, 6);
        if (o.text && o.text.length > 0) {
            material = [];
            for (let t of o.text) {
                if (t != "") material.push(get_material({ map: create_text_texture(t, o.c0, o.c1) }, o));
                else material.push(get_material({ color: o.c1 || o.c0 }, o));
            }
        }
        else {
            material = get_material({ color: o.c1 || o.c0 }, o);
            recolor = true;
        }
        if (o.c1 == "") material.wireframe = true;
        if (o.tlt) add_label_on_top(ctx, cvs, group, { tlt: o.tlt, xc: o.xc, yc: o.yc, z0: o.z0, z1: o.z1 });
        let cube = new THREE.Mesh(geometry, material);
        if (recolor) cube.name = "main";
        group.add(cube);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) reset_object(o, 0.5 * (x0 + x1), 0.5 * (y0 + y1), 0.5 * (z0 + z1), o.rx, o.ry, o.rz, o.rt0, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o.c0, o.c1);
    return o.obj;
}

/**
 * Draw a sphere, primitive TODO repeated half-sphere and repeated material
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {number} x Center x
 * @param {number} y Center y
 * @param {number} z Center z
 * @param {number} rx Radius x
 * @param {number} ry Radius y
 * @param {number} rz Radius z
 * @param {any} o The object
 * @returns {any}
 */
export function draw_sphere(ctx, cvs, x, y, z, rx, ry, rz, o) {
    if (!o.obj) {
        let group = new THREE.Group();
        let geometry;
        if ((o.a == 0 || o.a == 2 * Math.PI) && (o.a1 == Math.PI || o.a1 == 2 * Math.PI)) geometry = get_three("sphere") || get_three("sphere", new THREE.SphereGeometry(1, 32, 32, 0, Math.PI * 2, 0, Math.PI));
        else geometry = new THREE.SphereGeometry(1, 32, 32, 0, Math.PI * 2, o.a0, o.a);
        let material = get_material({ color: o.c1 }, o);
        if (o.c1 == "") material.wireframe = true;
        if (o.tlt) add_label_on_top(ctx, cvs, group, { tlt: o.tlt, xc: o.xc, yc: o.yc, z0: o.z0, z1: o.z1 });
        let sphere = new THREE.Mesh(geometry, material);
        sphere.name = "main";
        sphere.userData = o;
        group.add(sphere);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) reset_object(o, x, y, z, o.rx, o.ry, o.rz, o.rt0, rx, ry, rz, o.c0, o.c1);
    return o.obj;
}

/**
 * Add a label of top of an object
 * @param {any} ctx Context 
 * @param {any} cvs Canvas
 * @param {any} group The three group
 * @param {any} o The object
 */
export function add_label_on_top(ctx, cvs, group, o) {
    if (o.tlt) {
        let label = draw_label_three(ctx, cvs, o.tlt, o.xc, o.yc, Math.max(o.z0, o.z1) + 0.075 * 0.75, 0.075, { ...o });
        label.name = "tlt";
        label.visible = false;
        group.add(label);
    }
}

/**
 * Draw a cone, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_cone(ctx, cvs, x, y, z, r, h, o) {
    if (!o.obj) {
        let group = new THREE.Group();
        let geometry = get_three("cone") || get_three("cone", new THREE.ConeGeometry(1, 1, 32, 32, false, 0, Math.PI * 2));
        let material = get_material({ color: o.c1 }, o);
        if (o.c1 == "") material.wireframe = true;
        let cone = new THREE.Mesh(geometry, material);
        cone.name = "main";
        cone.translateY(0.5);
        group.add(cone);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) reset_object(o, x, y, z, o.rx, o.ry, o.rz, o.rt0, r, r, h, o.c0, o.c1);
    return o.obj;
}

export function draw_regular(ctx, cvs, x, y, z, r, n, o) {
    if (!o.obj) {
        let group = new THREE.Group();
        let geometry;
        if (n == 4) geometry = get_three("tetrahedron") || get_three("tetrahedron", new THREE.TetrahedronGeometry(1));
        else if (n == 6) geometry = get_three("box") || get_three("box", new THREE.BoxGeometry(1, 1, 1, 8, 8, 8));
        else if (n == 8) geometry = get_three("octahedron") || get_three("octahedron", new THREE.OctahedronGeometry(1));
        else if (n == 12) geometry = get_three("icosahedron") || get_three("icosahedron", new THREE.IcosahedronGeometry(1));
        else if (n == 20) geometry = get_three("dodecahedron") || get_three("dodecahedron", new THREE.DodecahedronGeometry(1));
        else geometry = get_three("sphere") || get_three("sphere", new THREE.SphereGeometry(1, 32, 32, 0, Math.PI * 2, 0, Math.PI));
        let material = get_material({ color: o.c1 }, o);
        if (o.c1 == "") material.wireframe = true;
        let shape = new THREE.Mesh(geometry, material);
        shape.name = "main";
        group.add(shape);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) reset_object(o, x, y, z, o.rx, o.ry, o.rz, o.rt0, r, r, r, o.c0, o.c1);
    return o.obj;
}

export function draw_offset_tube(ctx, cvs, x0, y0, z0, x1, y1, z1, r0, r1, o) {
    let u = unit_vec([x1 - x0, y1 - y0, z1 - z0], 1);
    draw_tube(ctx, cvs, x0 + r0 * u[0], y0 + r0 * u[1], z0 + r0 * u[2], x1 - r1 * u[0], y1 - r1 * u[1], z1 - r1 * u[2], o);
}

/**
 * Draw a cylinder, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_tube(ctx, cvs, x0, y0, z0, x1, y1, z1, o) {
    if (!o.obj) {
        let l = dist([x0, y0, z0], [x1, y1, z1], 2);
        let group = new THREE.Group();
        let geometry;
        if (o.a == 0 && (o.a1 == Math.PI || o.a1 == 2 * Math.PI)) geometry = get_three("cylinder") || get_three("cylinder", new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, 0, 2 * Math.PI));
        else geometry = new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, o.a0, o.a);
        let material;
        if (typeof o.text == "string") o.text = rep(o.text, 3);
        let recolor = false;
        if (o.text && o.text.length > 0) {
            material = [];
            for (let t in o.text) {
                if (o.text[t] != "") {
                    if (Number(t) == 0 || o.a == Math.PI * 2) material.push(get_material({ map: create_text_texture(o.text[t], o.c0, o.c1) }, o));
                    else material.push(get_material({ map: create_circle_text_texture(o.text[t], o.c0, o.c1, o.a0, o.a1) }, o));
                }
                else material.push(get_material({ color: o.c1 }, o));
            }
        }
        else {
            material = get_material({ color: o.c1 }, o);
            recolor = true;
        }
        let line = new THREE.Mesh(geometry, material);
        if (recolor) line.name = "main";
        group.add(line);
        let art = (o.art || 1) * 4;
        if (o.ar.includes("->")) {
            let arrowGeometry = get_three("cone") || get_three("cone", new THREE.ConeGeometry(1, 1, 32, 32, false, 0, Math.PI * 2));
            let arrow = new THREE.Mesh(arrowGeometry, material);
            arrow.scale.set(art, art * 2 * o.t0 / l, art);
            arrow.translateY(0.5 - art * o.t0 / l);
            group.add(arrow);
            if (recolor) arrow.name = "side";
        }
        if (o.ar.includes("<-")) {
            let arrowGeometry = get_three("cone") || get_three("cone", new THREE.ConeGeometry(1, 1, 32, 32, false, 0, Math.PI * 2));
            let arrow = new THREE.Mesh(arrowGeometry, material);
            arrow.scale.set(art, art * 2 * o.t0 / l, art);
            arrow.translateY(- 0.5 + art * 2 * o.t0 / l);
            group.add(arrow);
            if (recolor) arrow.name = "side";
        }
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) {
        let v = [x1 - x0, y1 - y0, z1 - z0];
        let l = norm(v);
        let n = cross(v, [0, 0, 1]);
        let ag = angle_between([0, 0, 1], v, n);
        reset_object(o, 0.5 * (x0 + x1), 0.5 * (y0 + y1), 0.5 * (z0 + z1), n[0], n[1], n[2], ag, o.t0, o.t0, l, o.c0, o.c1);
    }
    return o.obj;
}

/**
 * Draw a triangle, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_triangle_three(ctx, cvs, x0 = 0, y0 = 0, z0 = 0, x1 = 0, y1 = 0, z1 = 0, x2 = 0, y2 = 0, z2 = 0, o = {}) {
    if (!o.obj) {
        let group = new THREE.Group();
        let angle = angle_between([x1 - x0, y1 - y0, z1 - z0], [x2 - x0, y2 - y0, z2 - z0]);
        let geometry;
        if (angle == Math.PI / 2 || angle != Math.PI / 2) {
            geometry = get_three("triangle");
            if (!geometry) {
                let shape = new THREE.Shape();
                shape.moveTo(0, 0);
                shape.lineTo(0, 1);
                shape.lineTo(1, 0);
                shape.lineTo(0, 0);
                geometry = get_three("triangle", new THREE.ExtrudeGeometry(shape, { depth: o.t0, bevelEnabled: false }));
            }
        }
        let material = get_material({ color: o.c1 }, o);
        let triangle = new THREE.Mesh(geometry, material);
        triangle.rotateX(Math.PI / 2);
        group.add(triangle);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) {
        let v1 = [x1 - x0, y1 - y0, z1 - z0];
        let v2 = [x2 - x0, y2 - y0, z2 - z0];
        let v3 = [x2 - x1, y2 - y1, z2 - z1];
        let nn = cross(v1, v2);
        let n = cross(nn, [0, 0, 1]);
        let r = angle_between([0, 0, 1], nn, n);
        let r1 = rotate_axis_angle([1, 0, 0], n, r);
        let r2 = rotate_axis_angle([0, 1, 0], n, r);
        let i1 = nearest_point_on_line([x0, y0, z0], r1, [x1, y1, z1], v3);
        let i2 = nearest_point_on_line([x0, y0, z0], r2, [x1, y1, z1], v3);
        let d1 = dist([x0, y0, z0], i1);
        let d2 = dist([x0, y0, z0], i2);
        reset_object(o, x0, y0, z0, n[0], n[1], n[2], r, d1, d2, 1, o.c0, o.c1);
    }
    return o.obj;
}

/**
 * Draw a text, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_text_three(ctx, cvs, o) {
    if (!o.obj) {
        let loader = new THREE.FontLoader();
        let group = new THREE.Group();
        loader.load('helvetiker_regular.typeface.json', function (font) {
            let geometry = new THREE.TextBufferGeometry(o.txt, { font: font, size: o.dx, height: 0 });
            let material = get_material({ color: o.color }, o);
            let mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(o.xc - o.rx0, o.yc - o.ry0, o.zc - o.rz0);
            group.add(mesh);
            group.position.set(o.rx0, o.ry0, o.rz0);
            group.setRotationFromAxisAngle(vec_three([o.rx1 - o.rx0, o.ry1 - o.ry0, o.rz1 - o.rz0], true), o.rt0);
        });
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    return o.obj;
}

/**
 * Draw a sprite, label, primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {string} text Text
 * @param {number} x Center x
 * @param {number} y Center y
 * @param {number} z Center z
 * @param {number} h Height of text
 * @param {any} o The object
 * @returns 
 */
export function draw_label_three(ctx, cvs, text, x = 0, y = 0, z = 0, h = 1, o = {}) {
    if (!o.obj) {
        let font = font_width(text, h, "Arial");
        let group = new THREE.Group();
        let material = new THREE.SpriteMaterial({ map: create_text_texture(to_display_txt(text), o.c1 || "black", "white", 100, 100 / h * font, 0), color: "white" });
        let sprite = new THREE.Sprite(material);
        group.add(sprite);
        if (ctx && cvs == -1) ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    if (o.up) {
        let font = font_width(text, h, "Arial");
        reset_object(o, x, y, z, o.rx, o.ry, o.rz, o.rt0, font, font, h, o.c0, o.c1);
    }
    return o.obj;
}

/**
 * Draw a batch of objects, primitive
 * @param {*} ctx The context of the canvas
 * @param {*} cvs The canvas element
 * @param {*} o The object
 */
export function draw_batch(ctx, cvs, o) {
    if (!o.obj) {
        let geo = get_three(o.sp || "sphere");
        let mat = get_material({ color: "white" }, o);
        let n = o.pts.length;
        let instance = new THREE.InstancedMesh(geo, mat, n);
        if (ctx && cvs == -1) ctx.add(instance);
        o.obj = instance;
        o.upi = rep(true, n);
    }
    if (o.up) {
        let n = o.pts.length;
        let dummy = new THREE.Object3D();
        let g = { obj: dummy };
        for (let i = 0; i < n; i++) {
            if (o.upi[i]) {
                let p = o.pts[i];
                reset_object(g, ...p);
                dummy.updateMatrix();
                o.obj.setMatrixAt(i, dummy.matrix);
                o.obj.setColorAt(i, new THREE.Color(get_i(o.c0s, i, "", true) || get_i(o.c1s, i, "", true) || "black"));
                o.obj.instanceMatrix.needsUpdate = true;
                o.obj.instanceColor.needsUpdate = true;
                o.upi[i] = false;
            }
        }
        o.up = false;
    }
    return o.obj;
}

/**
 * Draw an edge, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} e The object
 */
export function draw_edge_three(ctx, cvs, e) {
    //draw_tube(ctx, cvs, e.x0, e.y0, e.z0, e.x1, e.y1, e.z1, e);
    //draw_offset_tube(ctx, cvs, e.x0, e.y0, e.z0, e.x1, e.y1, e.z1, e.r0, e.r1, e);
}

/**
 * Draw an node, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} e The object
 */
export function draw_node_three(ctx, cvs, v) {
    draw_sphere(ctx, cvs, v.x, v.y, v.z, 0.5 * v.dx, 0.5 * v.dx, 0.5 * v.dx, v);
}

/**
 * Draw a list of sprites, labels, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {string[]} text Text list
 * @param {number} x0 Center x
 * @param {number} y0 Center y
 * @param {number} z0 Center z
 * @param {number} x1 Center x
 * @param {number} y1 Center y
 * @param {number} z1 Center z
 * @param {number} h Height of text
 * @param {any} o The object
 * @returns 
 */
export function draw_label_list(ctx, cvs, text = [], x0 = 0, x1 = 1, y0 = 0, y1 = 1, z0 = 0, z1 = 1, h = 1, o = {}) {
    if (!o.obj) {
        let group = new THREE.Group();
        let n = text.length;
        if (n >= 2) {
            let off = (o.cts ? 1 : 0);
            let dx = (x1 - x0) / (n - off);
            let dy = (y1 - y0) / (n - off);
            let dz = (z1 - z0) / (n - off);
            off = (1 - off) * 0.5;
            let fx = min_above_zero([dx, o.dx0], 0, 20) * 0.75;
            for (let i = 0; i < n; i++) group.add(draw_label_three(ctx, cvs + 1, text[i], x0 + (i + off) * dx, y0 + (i + off) * dy, z0 + (i + off) * dz, h, o));
        }
        ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    return o.obj;
}

/**
 * Draw a point, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_point_three(ctx, cvs, shape, x, y, z, r, o) {
    if (starts_with(shape, ["cir", "disc", "o"])) return draw_sphere(ctx, cvs, x, y, z, r, r, r, o);
    else if (starts_with(shape, ["rect", "sq"])) return draw_cube(ctx, cvs, x - r, y - r, z - r, x + r, y + r, z + r, o);
    else return draw_sphere(ctx, cvs, x, y, z, r, r, r, o);
}

/**
 * Draw a plane, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_plane(ctx, cvs, wx, wy, wz, b, sx, sy, o) {
    if (!o.obj) {
        let t = o.t0 || 0.1;
        let group = draw_cube(ctx, cvs + 1, - 0.5, - 0.5, - 0.5 * t, 0.5, 0.5, 0.5 * t, { ...o });
        if (ctx && cvs == -1) ctx.add(group);
        o.dx = o.dx || sx || 1;
        o.dy = o.dy || sy || 1;
        o.obj = group;
    }
    if (o.up) {
        if (wx == 0 && wy == 0 && wz == 0) wz = 1;
        if (is_vec(b)) {
            o.x = b[0];
            o.y = b[1];
            o.z = b[2];
        }
        else {
            if (wz != 0) o.z = -(wx * o.x + wy * o.y + b) / wz;
            else if (wy != 0) o.y = -(wx * o.x + wz * o.z + b) / wy;
            else if (wx != 0) o.x = -(wz * o.z + wy * o.y + b) / wx;
        }
        let n = cross([wx, wy, wz], [0, 0, 1]);
        let ag = angle_between([0, 0, 1], [wx, wy, wz], n);
        let w = o.dx || 1;
        let h = o.dy || 1;
        o.obj.scale.set(w, 0.01, h);
        reset_object(o, o.x, o.y, o.z, n[0], n[1], n[2], ag, 0, 0, 0, o.c0, o.c1);
    }
    return o.obj;
}

/**
 * Draw a car, non-primitive
 * @param {any} ctx Context
 * @param {any} cvs Canvas
 * @param {number} x X
 * @param {number} y Y
 * @param {number} z Z
 * @param {number} dx Width
 * @param {number} dy Length
 * @param {number} dz Height
 * @param {object} o Object 
 */
export function draw_car(ctx, cvs, x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 0, o = {}) {
    if (!o.obj) {
        let group = new THREE.Group();
        group.add(draw_cube(ctx, cvs + 1, -0.45, -0.45, -0.45, 0.45, 0.45, 0.15, { ...o, c0: "black", c1: "silver", up: true }));
        group.add(draw_tube(ctx, cvs + 1, 0, -0.5, -0.4, 0, 0.5, -0.4, { ...o, c1: "gray", t0: 0.125, up: true }));
        group.add(draw_tube(ctx, cvs + 1, 0.3, -0.5, -0.4, 0.3, 0.5, -0.4, { ...o, c1: "gray", t0: 0.125, up: true }));
        group.add(draw_tube(ctx, cvs + 1, -0.3, -0.5, -0.4, -0.3, 0.5, -0.4, { ...o, c1: "gray", t0: 0.125, up: true }));
        group.add(draw_tube(ctx, cvs + 1, -0.4, -0.4, 0, -0.4, -0.4, 0.5, { ...o, c1: "black", t0: 0.02, up: true }));
        group.add(draw_cone(ctx, cvs + 1, -0.4, -0.4, 0.4, 0.1, 0.3, { ...o, c1: "red", rx: 0, ry: 1, rz: 0, r0: 0.5 * Math.PI, up: true }));
        if (ctx && cvs == -1) ctx.add(group);
        o.obj = group;
        o.up = true;
    }
    if (o.up) reset_object(o, x, y, z, o.rx, o.ry, o.rz, o.rt1, dx, dy, dz, o.c0, o.c1);
    return o.obj;
}

/**
 * Draw an axis, non-primitive
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas element
 * @param {any} o The object
 * @returns {any}
 */
export function draw_axes(ctx, cvs, o) {
    if (!o.obj) {
        let group = new THREE.Group();
        o.ar = "->";
        if (o.x0 != o.x1) {
            let c = get_i(o.c1s, 0, "red");
            let no = { ...o, c1: c };
            group.add(draw_tube(ctx, cvs + 1, o.x0, 0, 0, o.x1, 0, 0, { ...no }));
            let lab = get_i(o.names, 0, "");
            if (lab) group.add(draw_label_three(ctx, cvs + 1, lab, o.x1 + o.dx * 0.05, 0, 0, o.dx * 0.075, { ...no }));
            if (o.x_lab) group.add(draw_label_list(ctx, cvs + 1, o.x_lab, o.x0, o.x1, 0, 0, 0 - o.dz * 0.1, 0 - o.dz * 0.1, 0.05, { ...no }));
        }
        if (o.y0 != o.y1) {
            let c = get_i(o.c1s, 1, "green");
            let no = { ...o, c1: c };
            group.add(draw_tube(ctx, cvs + 1, 0, o.y0, 0, 0, o.y1, 0, { ...no }));
            let lab = get_i(o.names, 1, "");
            if (lab) group.add(draw_label_three(ctx, cvs + 1, lab, 0, o.y1 + o.dy * 0.05, 0, o.dx * 0.075, { ...no }));
            if (o.y_lab) group.add(draw_label_list(ctx, cvs + 1, o.y_lab, 0, 0, o.y0, o.y1, 0 - o.dz * 0.1, 0 - o.dz * 0.1, 0.05, { ...no }));
        }
        if (o.z0 != o.z1) {
            let c = get_i(o.c1s, 2, "blue");
            let no = { ...o, c1: c, cts: true };
            group.add(draw_tube(ctx, cvs + 1, 0, 0, o.z0, 0, 0, o.z1, { ...no }));
            let lab = get_i(o.names, 2, "");
            if (lab) group.add(draw_label_three(ctx, cvs + 1, lab, 0, 0, o.z1 + o.dz * 0.05, o.dx * 0.075, { ...no }));
            if (o.z_lab) group.add(draw_label_list(ctx, cvs + 1, o.z_lab, 0 - o.dx * 0.05, 0 - o.dx * 0.05, 0 - o.dy * 0.05, 0 - o.dy * 0.05, o.z0, o.z1, 0.05, { ...no }));
        }
        ctx.add(group);
        group.name = o.name;
        o.obj = group;
    }
    return o.obj;
}

/**
 * Find the intersection of the point on screen with an object
 * @param {any} p The point
 * @param {any} scene The scene
 * @param {any} camera The camera
 * @param {any} raycaster Raycaster
 * @param {boolean} one Whether to return the first one 
 * @returns {any}
 */
export function ray_cast(p, scene, camera, raycaster, one = false) {
    let pt = vec_three([p.x, p.y]);
    raycaster.setFromCamera(pt, camera);
    let intersects = raycaster.intersectObjects(scene.children).map(it => it.object);
    return (one ? intersects[0] : intersects);
}

/**
 * Return default sizes
 * @param {string} type Name
 * @returns {any}
 */
export function get_size(type = "node") {
    let list = get_global("def", "list");
    if (!list) {
        let def = { node: 40, pen: 2, closure: 10, close: 10, accept: 0.1, adj: 20, latex: 0.4, point: 10, pt: 0.01, arrow: 3, control: 50, x_tick: 10, y_tick: 10, skip: 3 };
        list = get_global("def", "list", def);
    }
    return search_start(type, list);
}

/**
 * Set default sizes
 * @param {string} type Name
 * @param {number} value Value
 * @returns {any}
 */
export function set_size(type = "node", value = 0) {
    let list = get_global("def", "list");
    if (!list) {
        get_size("");
        list = get_global("def", "list");
    }
    list[type] = value;
}
//#endregion

//#region Graphics Objects
// TODO adjust to grid
export function organize(nx = 0, ny = 0, objects = []) {
    let adjust_size = get_size("adjust");
    let grids = objects.filter(o => starts_with(o.type, "graph-grid"));
    if (grids.length == 0) {
        objects.push({ type: "graph-grid", x: nx, y: ny, dx: 0, dy: 0, da: adjust_size, fx: 0, fy: 0 });
        return { x: nx, y: ny };
    }
    else {
        let min_adjust;
        min_adjust = { x: 0, y: 0, v: adjust_size, dx: 0, dy: 0, da: adjust_size, nx: nx, ny: ny, fx: 0, fy: 0 };
        let arg_min_adjust = -1;
        let adjust = {};
        adjust = { x: 0, y: 0, v: 0, dx: 0, dy: 0, da: adjust_size, nx: nx, ny: ny, fx: 0, fy: 0 };
        let n = grids.length;
        for (let i in grids) {
            adjust = compute_adjustment(nx, ny, grids[n - 1 - Number(i)]);
            if (adjust.v < min_adjust.v) {
                min_adjust = adjust;
                arg_min_adjust = n - 1 - Number(i);
            }
        }
        if (arg_min_adjust < 0) objects.push({ type: "graph-grid", x: nx, y: ny, dx: 0, dy: 0, da: adjust_size, fx: 0, fy: 0 });
        else {
            remove_object_by_type(objects, "graph-grid");
            for (let i in grids) {
                if (Number(i) == arg_min_adjust) objects.push({ type: "graph-grid", x: min_adjust.x, y: min_adjust.y, dx: min_adjust.dx, dy: min_adjust.dy, da: adjust_size, fx: min_adjust.fx, fy: min_adjust.fy });
                else objects.push(grids[i]);
            }
        }
        return { x: min_adjust.nx, y: min_adjust.ny };
    }
}

/**
 * TODO Align to grid
 */
export function compute_adjustment(x = 0, y = 0, g = { x: 0, y: 0, dx: 0, dy: 0, da: 1, fx: 0, fy: 0 }) {
    let nx = nearest_position(x, g.x, g.dx);
    let ny = nearest_position(y, g.y, g.dy);
    let nfx = 0;
    let nfy = 0;
    if (g.dx != 0) nfx = (nx - g.x) / g.dx;
    if (g.dy != 0) nfy = (ny - g.y) / g.dy;
    if (nfx < -1 || nfx > g.fx + 1 || nfy < -1 || nfy > g.fy + 1) {
        return { nx: x, ny: y, v: g.da * 2, x: g.x, y: g.y, dx: g.dx, dy: g.dy, fx: 0, fy: 0 };
    }
    else {
        if (nfx == -1) nfx = g.fx + 1;
        else nfx = Math.max(nfx, g.fx);
        if (nfy == -1) nfy = g.fy + 1;
        else nfy = Math.max(nfy, g.fy);
    }
    let delta_x = Math.abs(nx - x);
    let delta_y = Math.abs(ny - y);
    if (g.dx == 0 && g.dy == 0) {
        if (delta_x < g.da) return { nx: nx, ny: y, v: delta_x * 2, x: Math.min(nx, g.x), y: Math.min(y, g.y), dx: 0, dy: delta_y, fx: nfx, fy: nfy + 1 };
        else if (delta_y < g.da) return { nx: x, ny: ny, v: delta_y * 2, x: Math.min(x, g.x), y: Math.min(ny, g.y), dx: delta_x, dy: g.dy, fx: nfx + 1, fy: nfy };
    }
    else if (g.dx == 0) {
        if (delta_x < g.da) return { nx: nx, ny: ny, v: delta_x + delta_y, x: Math.min(nx, g.x), y: Math.min(ny, g.y), dx: g.dx, dy: g.dy, fx: nfx, fy: nfy };
        else if (delta_y < g.da) return { nx: x, ny: ny, v: delta_y * 2, x: Math.min(x, g.x), y: Math.min(ny, g.y), dx: delta_x, dy: g.dy, fx: nfx + 1, fy: nfy };
    }
    else if (g.dy == 0) {
        if (delta_y < g.da) return { nx: nx, ny: ny, v: delta_x + delta_y, x: Math.min(nx, g.x), y: Math.min(ny, g.y), dx: g.dx, dy: g.dy, fx: nfx, fy: nfy };
        else if (delta_x < g.da) return { nx: nx, ny: y, v: delta_x * 2, x: Math.min(nx, g.x), y: Math.min(y, g.y), dx: g.dx, dy: delta_y, fx: nfx, fy: nfy + 1 };
    }
    return { nx: nx, ny: ny, v: delta_x + delta_y, x: Math.min(nx, g.x), y: Math.min(ny, g.y), dx: g.dx, dy: g.dy, fx: nfx, fy: nfy };
}

export function short_straw(line = [{ x: 0, y: 0 }]) {
    let sample = short_straw_sample(line);
    let corners = short_straw_corner(sample);
    return corners;
}

export function short_straw_corner(line = [{ x: 0, y: 0 }]) {
    let corner = [0];
    let n = line.length;
    let straws = rep(0, n);
    let w = 3;
    for (let i = w; i < n - w; i++) straws[i] = dist([line[i - w].x, line[i - w].y], [line[i + w].x, line[i + w].y]);
    let t = median(straws) * 0.95;
    let arg = 0;
    let min = 0;
    let ind = w;
    let count = 0;
    while (ind < n - w && count < n * n) {
        if (straws[ind] < t) {
            min = Number.POSITIVE_INFINITY;
            arg = ind;
            while (ind < n - w && straws[ind] < t) {
                if (straws[ind] < min) {
                    min = straws[ind];
                    arg = ind;
                }
                ind++;
            }
            corner.push(ind - w);
        }
        ind++;
        count++;
    }
    corner.push(n - 1);
    let cot = true;
    let c1 = 0;
    let c2 = 0;
    let counter = 0;
    while (cot && counter < n) {
        ind = 1;
        n = corner.length;
        count = 0;
        while (ind <= n && count < n) {
            c1 = corner[ind - 1];
            c2 = corner[ind];
            if (!short_straw_is_line(line, c1, c2)) {
                min = Number.POSITIVE_INFINITY;
                arg = 0;
                t = (c2 - c1) / 2;
                for (let j = c1 + t; j <= c2 - t; j++) {
                    if (straws[j] < min) {
                        min = straws[j];
                        arg = j;
                    }
                }
                if (arg) corner.splice(ind, 0, arg);
                cot = false;
            }
            ind++;
            count++;
        }
        counter++;
    }
    ind = 1;
    n = corner.length;
    count = n;
    while (ind < n - 1 && count < n) {
        c1 = corner[ind - 1];
        c2 = corner[ind + 1];
        if (short_straw_is_line(line, c1, c2)) {
            corner.splice(ind, 1);
            ind--;
        }
        ind++;
        count++;
    }
    return corner;
}

export function short_straw_is_line(line = [{ x: 0, y: 0 }], a = 0, b = 0) {
    let thr = 0.95;
    let dis = dist([line[a].x, line[a].y], [line[b].x, line[b].y]);
    let path = 0;
    for (let i = a; i < b; i++) {
        path += dist([line[i].x, line[i].y], [line[i + 1].x, line[i + 1].y]);
    }
    return dis / path > thr;
}

export function short_straw_sample(line = [{ x: 0, y: 0 }]) {
    let n = line.length;
    let last = line[n - 1];
    let s = dist([last.min_x, last.min_y], [last.max_x, last.max_y]) / 40;
    let td = 0;
    let d = 0;
    let sample = [line[0]];
    let pti = [0, 0];
    let ptm = [0, 0];
    let q = [0, 0];
    let t = 0;
    let pts = line.map(li => [li.x, li.y]);
    for (let i = 1; i < n; i++) {
        pti = pts[i];
        ptm = pts[i - 1];
        d = dist(ptm, pti);
        if (td + d >= s) {
            t = (s - td) / d;
            q = vec_add(ptm, pti, (1 - t), t);
            sample.push({ x: q[0], y: q[1] });
            pts.splice(i, 0, q);
            td = 0;
            n++;
        }
        else td += d;
    }
    sample[sample.length - 1] = line[line.length - 1];
    return sample;
}

/**
 * Ram-er Douglas Peu-cke-r line simplification algorithm
 * @param {number[][]} p List of points 
 * @param {number} e Epsilon
 * @returns {number[][]} 
 */
export function rdp_simplify(p = [], e = 0.1) {
    let dis = rdp_max_distance(p);
    let result = [];
    if (dis[1] > e) {
        let r1 = rdp_simplify(p.slice(0, dis[0] + 1), e);
        let r2 = rdp_simplify(p.slice(dis[0]), e);
        result = [...r1.slice(0, r1.length - 1), ...r2];
    }
    else result = [p[0], p[p.length - 1]];
    return result;
}

/**
 * Ram-er Douglas Peu-cke-r find maximum line distance
 * @param {number[][]} p List of points 
 * @returns {number[]} 
 */
export function rdp_max_distance(p = []) {
    let d_max = 0;
    let index = 0;
    let end = p.length;
    let d = 0;
    for (let i = 1; i < end - 1; i++) {
        d = dist_from_point_to_line(p[i], p[0], p[end - 1]);
        if (d > d_max) {
            index = i;
            d_max = d;
        }
    }
    return [index, d_max];
}

export function rdp_reduce(p = [], n = 5, dots = []) {
    if (dots.length) {
        let lg = Math.floor(Math.log(n) / Math.log(2));
        if (dots.length < lg + 1) {
            let dis = rdp_max_distance(p);
            if (dots.length < lg) dots.push({ x: p[dis[0]], d: Number.POSITIVE_INFINITY });
            else dots.push({ x: p[dis[0]], d: dis[1] });
            rdp_reduce(p.slice(0, dis[0] + 1), n, dots);
            rdp_reduce(p.slice(dis[0]), n, dots);
        }
        return [];
    }
    else {
        dots.push({ x: p[0], d: Number.POSITIVE_INFINITY }, { x: p[p.length - 1], d: Number.POSITIVE_INFINITY });
        rdp_reduce(p, n, dots);
        dots.sort((a, b) => b.d - a.d);
        dots.splice(n);
        console.log(dots);
        return dots.map(di => di.x);
    }
}

/**
 * Vis-val-lin-gam-Why-att line simplification algorithm
 * @param {number[][]} p List of points 
 * @param {number} n Number of points to keep
 * @returns {number[][]} 
 */
export function vw_simplify(p = [], n = 4) {
    let a = [{ p: p[0], d: Number.POSITIVE_INFINITY }];
    let end = p.length;
    let arg = 0;
    let min = Number.POSITIVE_INFINITY;
    for (let i = 1; i < end - 1; i++) a.push({ p: p[i], d: triangle_area(p[i - 1], p[i], p[i + 1]) });
    a.push({ p: p[end - 1], d: Number.POSITIVE_INFINITY });
    for (let i = 0; i < end - n; i++) {
        arg = 0;
        min = Number.POSITIVE_INFINITY;
        for (let i = 1; i < a.length - 1; i++) {
            if (a[i].d < min) {
                arg = i;
                min = a[i].d;
            }
        }
        if (arg > 1) a[arg - 1].d = triangle_area(p[arg - 2], p[arg - 1], p[arg + 1]);
        if (arg < end - 1) a[arg + 1].d = triangle_area(p[arg - 1], p[arg + 1], p[arg + 2]);
        console.log(a.splice(arg, 1)[0]);
    }
    return a.map(ai => ai.p);
}

/**
 * Find the area of the triangle
 * @param {number[]} p0 Point 1
 * @param {number[]} p1 Point 2
 * @param {number[]} p2 Point 3
 * @returns {number}
 */
export function triangle_area(p0 = [], p1 = [], p2 = []) {
    return 0.5 * Math.abs(p0[0] * p1[1] + p1[0] * p2[1] + p2[0] * p0[1] - p0[0] * p2[1] - p1[0] * p0[1] - p1[0] * p1[1]);
}

/**
 * Add one list to object list
 * @param {object[]} objects The list 
 * @param {object[]} line The new line
 * @param {boolean} one Whether to add only one
 */
export function add_one_line(objects, line, one = false) {
    if (one) remove_object_by_type(objects, "ln");
    return { type: "ln", x0: line[0].x, y0: line[0].y, x1: line[line.length - 1].x, y1: line[line.length - 1].y };
}

/**
 * Compute the in-out-angle of a line from from to too.
 * @param {number[]} from From
 * @param {number[]} too To
 * @return {number}
 */
export function angle_in_out(from = [0, 0], too = [0, 0]) {
    return Math.atan2(too[1] - from[1], too[0] - from[0]);
}

/**
 * Convert handwriting to shape
 * @param {any[]} ln List of points
 * @param {string} type Type 
 * @param {number} count Number of segments 0 or 1 
 * @param {number} rounding Rounding 
 * @returns {any[]}
 */
export function line_to_shapes(ln = [{ x: 0, y: 0 }], type = "line", count = 0, rounding = 0.01) {
    let sample = short_straw_sample(ln);
    let corner = short_straw_corner(sample);
    if (count == 1) corner = [0, sample.length - 1];
    let list = [];
    if (starts_with(type, ["curve", "cubic", "quad"])) {
        let from = 0, too = 0, first = 0, second = 0, mid = 0;
        let ai = 0, ao = 0, a0 = 0, a1 = 0;
        let pt = rep(0, 5, 2);
        let pin = [];
        let quad = [];
        let cube = [];
        let pc = 1;
        for (let i = 1; i < corner.length; i++) {
            from = corner[i - 1];
            too = corner[i];
            first = Math.ceil((2 * from + too) / 3);
            second = Math.floor((2 * too + from) / 3);
            mid = Math.round((from + too) / 2);
            pin = [from, first, mid, second, too];
            for (let j = 0; j < pin.length; j++) {
                pt[j][0] = round(sample[pin[j]].x, rounding, false);
                pt[j][1] = round(sample[pin[j]].y, rounding, false);
            }
            if (!starts_with(type, ["cubic"])) quad = point_to_quad([pt[0], pt[2], pt[4]]);
            if (!starts_with(type, ["quad"])) cube = point_to_cubic([pt[0], pt[1], pt[3], pt[4]]);
            ai = rad_to_deg(angle_in_out(pt[0], pt[4]));
            ao = rad_to_deg(angle_in_out(pt[4], pt[0]));
            a0 = ai + round_to_direction(-ai + rad_to_deg((1 - pc) * angle_in_out(pt[0], quad[1]) + pc * angle_in_out(pt[0], cube[1])), 8);
            a1 = ao + round_to_direction(-ao + rad_to_deg((1 - pc) * angle_in_out(pt[4], quad[1]) + pc * angle_in_out(pt[4], cube[2])), 8);
            if (starts_with(type, ["quad"])) list.push({ type: "quad", x0: pt[0][0], y0: pt[0][1], x1: pt[2][0], y1: pt[2][1], x2: pt[4][0], y2: pt[4][1] });
            else if (starts_with(type, ["cubic"])) list.push({ type: "cubic", x0: pt[0][0], y0: pt[0][1], x1: pt[1][0], y1: pt[1][1], x2: pt[3][0], y2: pt[3][1], x3: pt[4][0], y3: pt[4][1] });
            else list.push({ type: "curve", x0: pt[0][0], y0: pt[0][1], a0: a0, a1: a1, x1: pt[4][0], y1: pt[4][1] });
        }
    }
    else if (starts_with(type, ["rect", "sq", "box"])) {
        let pt = ln[ln.length - 1];
        let x0 = round(pt.min_x, rounding, false);
        let x1 = round(pt.max_x, rounding, false);
        let y0 = round(pt.min_y, rounding, false);
        let y1 = round(pt.max_y, rounding, false);
        list.push({ type: "rect", x0: x0, y0: y0, x1: x1, y1: y1 });
    }
    else if (starts_with(type, ["cir", "ell", "oval"])) {
        let pt = ln[ln.length - 1];
        let rx = round(0.5 * (pt.max_x - pt.min_x), rounding, false);
        let ry = round(0.5 * (pt.max_y - pt.min_y), rounding, false);
        let cx = round(0.5 * (pt.max_x + pt.min_x), rounding, false);
        let cy = round(0.5 * (pt.max_y + pt.min_y), rounding, false);
        list.push({ type: "cir", x: cx, y: cy, xr: rx, yr: ry });
    }
    else {
        let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
        for (let i = 1; i < corner.length; i++) {
            x0 = round(sample[corner[i - 1]].x, rounding, false);
            y0 = round(sample[corner[i - 1]].y, rounding, false)
            x1 = round(sample[corner[i]].x, rounding, false);
            y1 = round(sample[corner[i]].y, rounding, false);
            list.push({ type: "line", x0: x0, y0: y0, x1: x1, y1: y1 });
        }
    }
    return list;
}

export function line_to_circle(ln = [{ x: 0, y: 0 }], xy = true, circle = false) {
    let dist = pair_dist(ln.map(l => [l.x, l.y]));
    let ij = arg_max_mat(dist);
}

/**
 * Sha-mos's Algorithm (Rotating Calipers)
 * @param {number[][]} ln The points
 * @return {number[][][]}
 */
export function sha_mos_algorithm(ln = [[0, 0]]) {
    let i0 = ln.length - 1;
    let j0 = 0;
    let i = 0;
    let j = i + 1;
    let out = [];
    while (triangle_area(ln[i], ln[i + 1], ln[j + 1]) > triangle_area(ln[i], ln[i + 1], ln[j])) {
        j++;
        j0 = j;
    }
    while (j != i0) {
        i++;
        out.push([ln[i], ln[j]]);
        while (triangle_area(ln[i], ln[i + 1], ln[j + 1]) > triangle_area(ln[i], ln[i + 1], ln[j])) {
            j++;
            if (i != j0 || j != i0) out.push([ln[i], ln[j]]);
            else return out;
        }
        if (triangle_area(ln[i], ln[i + 1], ln[j + 1]) == triangle_area(ln[i], ln[i + 1], ln[j])) {
            if (i != j0 || j != i0) out.push([ln[i], ln[j + 1]]);
            else out.push([ln[i + 1], ln[j]]);
        }
    }
    return out;
}

export function print_line(objects = [{ type: "none" }], ln = [{ x: 0, y: 0 }], canvas = "canvas", by = 0.01, eps = 20) {
    let line;
    if (eps > 0) {
        let ls = ln.map(li => [li.x, li.y]);
        ls = rdp_simplify(ls, eps);
        line = ls.map(li => ({ x: li[0], y: li[1] }));
    }
    else line = ln;
    let scale = get_object_by_type(objects, "scale", true);
    if (scale) scale_line_by_bounding_box(line, scale.bd1, scale.bd0);
    round_line(line, by);
    set_str(line.reduce((s, li) => s + round(li.x, 2) + " " + round(li.y, 2) + " ", ""), canvas + "_line");
}

export function click_objects(objects = [{ type: "none" }], ps = [{ x: 0, y: 0 }]) {
    let m = get_object_by_type(objects, "msg");
    let ck = false;
    for (let i = 0; i < m.length; i++) {
        if (m[i].txt) ck = true;
        m[i].txt = "";
    }
    if (!ck) {
        let g = find_grid(objects, ps[ps.length - 1]);
        if (g && g.clk) {
            let c = find_cell(g, ps[ps.length - 1]);
            g.clk(c, g);
        }
    }
}

// TODO make this work!
export function highlight_objects(objects = [{ type: "none" }], ps = [{ x: 0, y: 0 }], state = "", id = "", name = "") {
    let one = ends_with(state, "one");
    let x = ps[0].x;
    let y = ps[0].y;
    let done = false;
    let names = [];
    let ids = [];
    for (let o of objects) {
        if (starts_with(o.type, ["point", "pt", "cir", "rect"])) o.c0 = "";
        if (one && o.highlight) o.highlight = false;
        if (!done) {
            if (starts_with(o.type, ["point", "pt", "cir", "rect"]) && is_between(x, o.x0, o.x1) && is_between(y, o.y0, o.y1)) {
                o.highlight = true;
                o.c0 = "black";
                o.t0 = 3;
                names.push(o.name);
                ids.push(o.id);
                if (one) done = true;
            }
        }
    }
    if (get_elem(id)) set_str(vec_to_str_line(ids), id);
    if (get_elem(name)) set_str(vec_to_str_line(names), name);
}

// TODO move the last point
export function move_objects(objects = [{ type: "none" }], lines = [], ps = [{ x: 0, y: 0 }], state = "") {
    let all = is_substring(state, ["all"]) || !state.includes("_");
    let obj = is_substring(state, ["obj"]) || all;
    let line = is_substring(state, ["line"]) || all;
    let ups = [];
    let moved = 0;
    let from = ps[0];
    let tto = ps[ps.length - 1];
    let dx = tto.x - from.x;
    let dy = tto.y - from.y;
    let o;
    if (obj) {
        for (let i = objects.length - 1; i >= 0; i--) {
            o = objects[i];
            if (!o.bg) {
                if (starts_with(o.type, ["line", "ln"])) {
                    if (is_inside(from, o, "start")) {
                        o.x0 = tto.x;
                        o.y0 = tto.y;
                        ups.push(o);
                        if (moved == -1) break;
                        else moved = 1;
                    }
                    else if (is_inside(from, o, "end")) {
                        o.x1 = tto.x;
                        o.y1 = tto.y;
                        ups.push(o);
                        if (moved == 1) break;
                        else moved = -1;
                    }
                }
                else if (!starts_with(o.type, ["node", "edge"]) && moved == 0) {
                    if (is_inside(from, o, o.type)) {
                        o.mov = true;
                        ups.push(o);
                        moved = 2;
                        break;
                    }
                }
            }
        }
        if (moved = 2) {
            for (let o of objects) {
                if (o.sel || o.mov) {
                    o.mov = false;
                    translate_object(o, dx, dy, 0);
                }
            }
        }
    }
    if (line) {
        for (let l of lines) {
            if (l[l.length - 1].sel) {
                for (let li of l) {
                    li.x += dx;
                    li.y += dy;
                }
            }
        }
    }
    return ups;
}

export function select_objects(objects = [{ type: "none" }], lines = [], ps = [{ x: 0, y: 0 }], state = "") {
    let all = is_substring(state, ["all"]) || !state.includes("_");
    let node = is_substring(state, ["node"]) || all;
    let edge = is_substring(state, ["edge"]) || all;
    let obj = is_substring(state, ["obj"]) || all;
    let line = is_substring(state, ["line"]) || all;
    let part = true;
    let skip = get_size("skip");
    let tol = get_size("close");
    if (node || edge) {
        let param = state.substring(6);
        let v0 = find_vertex(objects, ps[0]);
        let v1 = find_vertex(objects, ps[ps.length - 1]);
        if (v0 !== undefined && v1 !== undefined) {
            let np = max_distance(ps);
            let distance = dist_from_point_to_line([np.x, np.y], [v0.x, v0.y], [v1.x, v1.y]);
            if (node && v0.x == v1.x && v0.y == v1.y && distance < v0.dx) {
                if (node) v0.sel = !v0.sel;
            }
            else if (edge) {
                let eg = objects.find(e => e.type == "edge" && e.id == v0.id + "-" + v1.id);
                if (eg) eg.sel = !eg.sel;
            }
        }
        let g0 = find_grid(objects, ps[0]);
        let g1 = find_grid(objects, ps[ps.length - 1]);
        if (g0 && g1 && g0.x0 == g1.x0 && g0.y0 == g1.y0 && g0.x1 == g1.x1 && g0.y1 == g1.y1 && g0.mat) {
            let copy = rep(false, g0.mat.length, g0.mat[0].length);
            let index = state.indexOf("thick");
            let thick = index >= 0 ? Math.max(Number(state.substring(index + 5)), 1) : 1;
            thick = Math.floor((thick - 1) / 2);
            for (let i = 0; i < ps.length; i++) {
                let cell = find_cell(g0, ps[i]);
                for (let j = -thick; j <= thick; j++) {
                    for (let k = -thick; k <= thick; k++) {
                        copy[cell[0] + j][cell[1] + k] = true;
                    }
                }
            }
            let cell = find_cell(g0, ps[ps.length - 1]);
            copy[cell[0]][cell[1]] = true;
            for (let i = 0; i < g0.mat.length; i++) {
                for (let j = 0; j < g0.mat[i].length; j++) {
                    if (copy[i][j]) {
                        if (param) g0.mat[i][j] = 1;
                        else if (g0.fill) g0.mat[i][j] = (g0.mat[i][j] + 1) % g0.fill.length;
                        else g0.mat[i][j] = 1 - g0.mat[i][j];
                    }
                }
            }
        }
    }
    ps.unshift(ps[ps.length - 1]);
    if (obj) {
        for (let o of objects) {
            if (is_containing(ps, o, o.in, part, tol, skip)) o.sel = true;
        }
    }
    if (line) {
        for (let i of lines) {
            if (is_containing(ps, i, "line", part, tol, skip)) i[i.length - 1].sel = true;
        }
    }
}

/**
 * Convert one polyline drawing to either a node or an edge and add to the list of objects
 * @param {any[]} objects List of existing objects
 * @param {any[]} ps List of points (x, y)
 * @param {string} state State
 * @returns {any}
 */
export function erase_objects(objects = [{ type: "none" }], lines = [], ps = [{ x: 0, y: 0 }], state = "") {
    let all = is_substring(state, ["all"]) || !state.includes("_");
    let node = is_substring(state, ["node"]) || all;
    let edge = is_substring(state, ["edge"]) || all;
    let obj = is_substring(state, ["obj"]) || all;
    let line = is_substring(state, ["line"]) || all;
    let skip = get_size("skip");
    let tol = get_size("close");
    if (node || edge) {
        let v0 = find_vertex(objects, ps[0]);
        let v1 = find_vertex(objects, ps[ps.length - 1]);
        if (v0 !== undefined && v1 !== undefined) {
            let np = max_distance(ps);
            let distance = dist_from_point_to_line([np.x, np.y], [v0.x, v0.y], [v1.x, v1.y]);
            if (node && v0.x == v1.x && v0.y == v1.y && distance < v0.dx) remove_vertex(objects, v0);
            else if (v0.x != v1.x || v0.y != v1.y || distance >= Math.max(v0.dx, v1.dx)) remove_edge(objects, v0, v1);
        }
    }
    if (obj) {
        let o = {};
        for (let i = objects.length - 1; i >= 0; i--) {
            o = objects[i];
            if (!o.vis && !o.hid && !o.bg && is_touching(ps, o, o.in, tol, skip)) objects.splice(i, 1);
        }
    }
    if (line) {
        let o = [];
        let last = {};
        for (let i = lines.length - 1; i >= 0; i--) {
            o = lines[i];
            last = o[o.length - 1];
            if (last && !last.vis && !last.hid && !last.bg && is_touching(ps, o, "line", tol, skip)) lines.splice(i, 1);
        }
    }
}

/**
 * Convert one polyline drawing to either a node or an edge and add to the list of objects
 * @param {any[]} objects List of existing objects
 * @param {any[]} ps List of points (x, y)
 * @param {string} state State
 * @returns {any}
 */
export function line_to_nodes(objects = [{ type: "none" }], ps = [{ x: 0, y: 0, min_x: 0, min_y: 0, max_x: 0, max_y: 0 }], state = "") {
    let all = is_substring(state, ["all"]) || !state.includes("_");
    let node = is_substring(state, ["node"]) || all;
    let edge = is_substring(state, ["edge"]) || all;
    let obj = is_substring(state, ["obj"]) || all;
    if (state == "move") {
        all = false;
        node = false;
        edge = false;
    }
    let v0 = find_vertex(objects, ps[0]);
    let v1 = find_vertex(objects, ps[ps.length - 1]);
    if (node && v0 == undefined && v1 == undefined) {
        let closure_size = get_size("closure");
        let node_size = get_size("node");
        let example = get_object_by_type(objects, "node", true);
        if (example) node_size = example.dx;
        let closed = dist([ps[0].x, ps[0].y], [ps[ps.length - 1].x, ps[ps.length - 1].y]) < closure_size;
        let small = ps[ps.length - 1].max_x - ps[ps.length - 1].min_x < node_size * 3;
        small = small && ps[ps.length - 1].max_y - ps[ps.length - 1].min_y < node_size * 3;
        if (closed && small) {
            let ids = objects.map(o => o.id || "");
            let c_id = next_id(ids);
            let sum_x = ps.reduce((prev, cur) => prev + cur.x, 0);
            let sum_y = ps.reduce((prev, cur) => prev + cur.y, 0);
            let count = ps.length;
            let np = organize(sum_x / count, sum_y / count, objects);
            update_vertex(objects, { type: "node", x: np.x, y: np.y, dx: node_size, accept: false, initial: undefined, name: c_id, id: c_id });
        }
    }
    //else if (node && v0 == undefined && v1 != undefined) {
    //    let angle = get_angle(v1.x, v1.y, ps[0].x, ps[0].y);
    //    angle = round_to_direction(angle);
    //    update_vertex(objects, { type: "node", x: v1.x, y: v1.y, r: v1.r, accept: v1.accept, initial: angle, name: v1.name, id: v1.id });
    //}
    else if (v0 != undefined && v1 == undefined) {
        let end = ps[ps.length - 1];
        update_vertex(objects, { type: "node", x: end.x, y: end.y, dx: v0.dx, accept: v0.accept, initial: v0.initial, name: v0.name, id: v0.id, bg: v0.bg });
    }
    else if (edge && v0 != undefined && v1 != undefined) {
        let node_size = Math.max(v0.dx, v1.dx);
        let np = max_distance(ps);
        let total_dist = dist_from_point_to_line([np.x, np.y], [v0.x, v0.y], [v1.x, v1.y]);
        if (v0.x == v1.x && v0.y == v1.y) {
            if (node && total_dist < node_size) update_vertex(objects, { type: "node", x: v0.x, y: v0.y, dx: v0.dx, accept: v0.accept, initial: v0.initial, name: v0.name, id: v0.id, bg: v0.bg }); // TODO Change to not accept back later.
            else if (total_dist >= node_size) {
                let angle = rad_to_deg(Math.atan2(np.y - v0.y, np.x - v0.x));
                angle = round_to_direction(angle);
                update_edge(objects, { type: "edge", x0: v0.x, y0: v0.y, x1: v1.x, y1: v1.y, ang: angle, dx0: v0.dx * 0.5, dx1: v1.dx * 0.5, id: v0.id + "-" + v1.id, name: "" });
            }
        }
        else {
            let side = side_of_line(np.x, np.y, v0.x, v0.y, v1.x, v1.y);
            let angle = total_dist > node_size ? (side * 45) : 0;
            update_edge(objects, { type: "edge", x0: v0.x, y0: v0.y, x1: v1.x, y1: v1.y, ang: angle, dx0: v0.dx * 0.5, r1: v1.dx * 0.5, id: v0.id + "-" + v1.id, name: "" });
        }
    }
    if (obj) return move_objects(objects, [], ps, state);
    else return [];
}

// TODO fix the names
/**
 * Return which side of the line from p0 to p1 is p on
 * @param {any} px The point
 * @param {any} py One point on the line
 * @returns {any}
 */
export function side_of_line(px = 0, py = 0, p0x = 0, p0y = 0, p1x = 0, p1y = 0) {
    return Math.sign((p1x - p0x) * (py - p0y) - (p1y - p0y) * (px - p0x));
}

/**
 * Update the edge that has the same from and to nodes as p
 * @param {any[]} objects The list of objects
 * @param {any} p The point x, y position
 * @returns {any}
 */
export function update_edge(objects = [{ type: "none" }], p = { id: "" }) {
    if (p.id !== undefined) {
        let i = objects.length;
        let t = -1;
        let e;
        while (i--) {
            e = objects[i];
            if (p.id !== undefined && p.id == e.id) {
                if (p.ang == e.ang) objects.splice(i, 1);
                else objects.splice(i, 1, p);
                t = i;
            }
        }
        if (t < 0) objects.push(p);
    }
}

/**
 * Remove the edge that has the same from p1 to p2
 * @param {any[]} objects The list of objects
 * @param {any} p0 The point x, y position of the first node
 * @param {any} p1 The point x, y position of the second node
 * @returns {any}
 */
export function remove_edge(objects = [{ type: "none" }], p0 = { id: 0 }, p1 = { id: 0 }) {
    if (p0.id !== undefined && p1.id !== undefined) {
        let i = objects.length;
        let e;
        while (i--) {
            e = objects[i];
            if (starts_with(e.type, "edge") && p0.x == e.x0 && p1.x == e.x1 && p0.y == e.y0 && p1.y == e.y1) objects.splice(i, 1);
        }
    }
}

/**
 * Update the vertex that has the same location as p
 * @param {any[]} objects The list of objects
 * @param {any} p The point x, y position
 * @returns {any}
 */
export function update_vertex(objects = [{ type: "none" }], p = { id: 0 }) {
    if (p.id !== undefined) {
        let i = objects.length;
        let t = -1;
        let v;
        while (i--) {
            v = objects[i];
            if (starts_with(v.type, "node") && p.id == v.id) {
                objects.splice(i, 1, p);
                t = i;
            }
            if (starts_with(v.type, "edge") && v.id.startsWith(p.id + "-")) {
                v.x0 = p.x;
                v.y0 = p.y;
            }
            if (starts_with(v.type, "edge") && v.id.endsWith("-" + p.id)) {
                v.x1 = p.x;
                v.y1 = p.y;
            }
        }
        if (t < 0) objects.push(p);
    }
}

/**
 * Remove the vertex that has the same location as p
 * @param {any[]} objects The list of objects
 * @param {any} p The point x, y position
 * @returns {any}
 */
export function remove_vertex(objects = [{ type: "none" }], p = { id: 0 }) {
    if (p.id !== undefined) {
        let i = objects.length;
        let v;
        while (i--) {
            v = objects[i];
            if (starts_with(v.type, "node") && v.id == p.id) objects.splice(i, 1);
            else if (starts_with(v.type, "edge") && (v.id.startsWith(p.id + "-") || v.id.endsWith("-" + p.id))) objects.splice(i, 1);
        }
    }
}

/**
 * Find the vertex the point p is inside
 * @param {any[]} objects The list of objects
 * @param {any} p The point x, y position
 * @returns {any}
 */
export function find_vertex(objects = [{ type: "none" }], p = { x: 0, y: 0 }) {
    return objects.find(v => starts_with(v.type, "node") && dist([v.x, v.y], [p.x, p.y]) <= v.dx);
}

/**
 * Find the grid the point p is inside
 * @param {object[]} objects The list of objects
 * @param {object} p The point x, y position
 * @returns {any}
 */
export function find_grid(objects = [{ type: "none" }], p = { x: 0, y: 0 }) {
    return objects.find(v => starts_with(v.type, "grid") && is_between(p.x, v.x0, v.x1) && is_between(p.y, v.y0, v.y1));
}

/**
 * Find the cell inside the grid the point p is inside
 * @param {object} g The grid object
 * @param {object} p The point x, y position
 * @returns {any}
 */
export function find_cell(g = { type: "grid" }, p = { x: 0, y: 0 }) {
    let n = g.mat.length;
    let m = g.mat[0].length;
    let i = clamp(Math.floor(scale_to(p.y, g.y0, g.y1, 0, n)), 0, n - 1);
    let j = clamp(Math.floor(scale_to(p.x, g.x0, g.x1, 0, m)), 0, m - 1);
    return [n - i - 1, j];
}

/**
 * Find the position of the cell inside the grid
 * @param {object} g The grid object
 * @param {number[]} ij The index
 */
export function pos_cell(g = { type: "grid" }, ij = [0, 0]) {
    let n = g.mat.length;
    let m = g.mat[0].length;
    let dy = Math.abs(g.y1 - g.y0) / n;
    let dx = Math.abs(g.x1 - g.x0) / m;
    return { x: (ij[1] + 0.5) * dx + Math.min(g.x0, g.x1), y: (n - ij[0] - 0.5) * dy + Math.min(g.y0, g.y1), dx: dx, dy: dy };
}

/**
 * Convert [x, y, z] to a single index
 * @param {number[]} coord Coordinate
 * @param {number[]|number} bound Bound
 */
export function coord_to_index(coord = [], bound = rep(2, coord.length)) {
    let bd = [];
    let n = coord.length;
    if (is_vec(bound)) bd = bound;
    else bd = rep(bound, n - 1);
    bd = bd.map(bi => Math.ceil(bi));
    bd.push(1);
    if (bd.length > coord.length) bd.splice(0, bd.length - coord.length);
    return dot(coord, cum_prod(bd, true));
}

/**
 * Convert a single index to [x, y, z]
 * @param {number} index Index
 * @param {number[]} bound Bound
 */
export function index_to_coord(index = 0, bound = [2, 2]) {
    let n = bound.length;
    let pd = cum_prod(bound, true);
    let rem = index;
    let coord = [];
    for (let i = 0; i < n; i++) {
        coord.push(Math.floor(rem / pd[i]));
        rem = rem % pd[i];
    }
    return coord;
}

/**
 * Compute contour line [[x0, y0, x1, y1], [x0', y0', x1', y1'], ...]
 * @param {number[]} x [top left, top right, bottom right, bottom left
 * @returns {any}
 */
export function marching_square(x = [0, 0, 0, 0], x0 = 0, y0 = 0, x1 = 1, y1 = 1) {
    if (x.length != 4) return [];
    let list = [];
    let casing = 8 * x[0] + 4 * x[1] + 2 * x[2] + 1 * x[3];
    if (index_of([1, 10, 14], casing) > -1) list.push([0, 0.5, 0.5, 0]);
    if (index_of([2, 5, 13], casing) > -1) list.push([0.5, 0, 1, 0.5]);
    if (index_of([3, 12], casing) > -1) list.push([0, 0.5, 1, 0.5]);
    if (index_of([4, 10, 11], casing) > -1) list.push([0.5, 1, 1, 0.5]);
    if (index_of([5, 7, 8], casing) > -1) list.push([0, 0.5, 0.5, 1]);
    if (index_of([6, 9], casing) > -1) list.push([0.5, 0, 0.5, 1]);
    return list.map(li => li.map((lij, j) => (j % 2 == 0 ? x0 + lij * (x1 - x0) : y0 + lij * (y1 - y0))));
}

/**
 * Plot implicit function f(x, y) = c
 * @param {function} f The function
 * @param {number} c The constant
 * @param {number} x_min The min x
 * @param {number} x_max The max x
 * @param {number} y_min The min y
 * @param {number} y_max The max y
 * @param {number} nx The number of x points
 * @param {number} ny The number of y points
 * @returns {any[]}
 */
export function imp_fun_to_lines(f = (x, y) => x + y, c = 0, x_min = 0, x_max = 1, y_min = 0, y_max = 1, nx = 100, ny = nx) {
    let xy = double_seq(x_min, x_max, 0, nx, y_min, y_max, 0, ny);
    let fxy = xy.map(xi => xi.map(xij => (f(xij[0], xij[1]) >= c ? 0 : 1)));
    let list = [];
    let lines = [];
    for (let i = 1; i < fxy.length; i++) {
        for (let j = 1; j < fxy[i].length; j++) {
            lines = marching_square([fxy[i - 1][j], fxy[i][j], fxy[i][j - 1], fxy[i - 1][j - 1]], xy[i - 1][j - 1][0], xy[i - 1][j - 1][1], xy[i][j][0], xy[i][j][1]);
            list.push(...lines.map(li => ({ type: "line", x0: li[0], y0: li[1], x1: li[2], y1: li[3] })));
        }
    }
    combine_group(list);
    return list;
}

/**
 * Plot function y = f(x)
 * @param {function} f The function
 * @param {number} x_min The min x
 * @param {number} x_max The max x
 * @param {number} y_min The min y
 * @param {number} y_max The max y
 * @param {number} n Number of points
 * @param {boolean} fy Whether the function is x = f(y)
 * @returns {any[]}
 */
export function fun_to_lines(f = (x) => x, x_min = 0, x_max = 1, y_min = 0, y_max = 1, n = 100, fy = false, param = {}) {
    let x = seq(fy ? y_min : x_min, fy ? y_max : x_max, 0, n);
    let fx = x.map(xi => f(xi));
    let list = [];
    if (fy) {
        for (let i = 1; i < fx.length; i++) list.push({ type: "line", y0: x[i - 1], x0: fx[i - 1], y1: x[i], x1: fx[i], ...param });
    }
    else {
        for (let i = 1; i < fx.length; i++) list.push({ type: "line", x0: x[i - 1], y0: fx[i - 1], x1: x[i], y1: fx[i], ...param });
    }
    combine_group(list);
    return list;
}

/**
 * Combine the objects as a tree
 * @param {object[]} list The list
 * @returns {any}
 */
export function combine_group(list = [{ type: "none" }]) {
    list[0].chd = list;
    list[0].prt = undefined;
    for (let i = 1; i < list.length; i++) {
        list[i].chd = undefined;
        list[i].prt = list[0];
    }
}

/**
 * Create fake subscript characters
 * @param {string} txt String with one _
 * @returns {any}
 */
export function to_display_txt(txt = "") {
    let s = String(txt);
    if (s.startsWith(":") && s.endsWith(":")) {
        return get_emoji(s.substring(1, s.length - 1));
    }
    else if (!s.includes(" ") && (s.indexOf("^") >= 0 || s.indexOf("_") >= 0)) {
        return display_text(s);
    }
    else if (s.indexOf("->") >= 0) {
        let list = s.split("->");
        return list[0] + String.fromCharCode(8594) + list[1];
    }
    else if (s.length == 1) return " " + s;
    else return s;
}

/**
 * Create list of lines
 * @param {number[][][]|number[][]|number[]} x First row is x, second row is y
 * @returns {any}
 */
export function mat_to_lines(x = [[[0]]], param = {}) {
    if (is_a3(x)) {
        update_param(param);
        let list = [];
        for (let i = 0; i < x.length; i++) {
            for (let j = 1; j < x[i].length; j++) list.push({ type: "line", x0: x[i][j - 1][0], y0: x[i][j - 1][1], x1: x[i][j][0], y1: x[i][j][1], c0: get_ij(param.c0s, i, j, "", true), id: (param.id || "l") + i, t0: param.t0 });
        }
        if (param.sp) {
            for (let i = 0; i < x.length; i++) list.push(...mat_to_points(x[i], [], { sp: get_i(param.sps, i, "", true), c0: get_i(param.c0s, i, "", true), tlt: get_i(param.tls, i, "", true) }));
        }
        return list;
    }
    if (is_mat(x)) {
        if (x.length < 2) return mat_to_lines([transpose([seq(0, x.length - 1, 1), x[0]])], param);
        else {
            let lines = [];
            for (let i = 1; i < x.length; i++) lines.push(transpose([x[0], x[i]]));
            return mat_to_lines(lines, param);
        }
    }
    else return mat_to_lines([transpose([seq(0, x.length - 1, 1), x])], param);
}

/**
 * Convert from n x 2 matrix to a list of points
 * @param {number[][]} pt List of points, [[x, y, z], [x, y, z], ...]
 * @param {number[]} y List of labels from 0 to number of classes - 1
 * @returns {object[]}
 */
export function mat_to_points(pt = [[0]], y = [0], param = {}) {
    if (!pt.length) return [];
    update_param(param);
    let m = n_cat(y) || 1;
    let color = param.c0s.length ? param.c0s : param.c1s;
    let wheel = (color.length == m ? color : (y.length == pt.length ? color_wheel(m) : ["black"]));
    let col = pt.map((_, i) => (color.length == m ? get_color_from_class(y[i], wheel, "") : get_i(color, i, "", true) || get_color_from_class(y[i], wheel, "")));
    let base = param.dx0 || get_size("pt");
    //if (base < 1) base *= Math.max(...range_by_col(pt)) || 1;
    return pt.map((p, i) => ({ type: "point", sp: get_i(param.sps, i, "", true), x: p[0], y: p[1] || 0, z: p[2] || 0, r: base, bf: param.bf, tlt: get_i(param.tls, i, "", true), class: get_i(y, i, 0), c0: col[i], c1: col[i], id: (param.id || "p") + i, idx: Number(i) }));
}

/**
 * Create list of rectangle grid
 * @param {number[][]|number[][][]} y The colors (class or probabilities)
 * @param {object} param Parameters
 * @returns {object[]}
 */
export function mat_to_grid(y = [[0]], param = {}) {
    update_param(param);
    let m = is_a3(y) ? y[0][0].length : Math.max(2, (param.cat || n_cat(y)));
    if (param.c0s.length != m) param.c0s = color_wheel(m);
    if (param.c1s.length != m) param.c1s = color_wheel(m);
    param.ndx = y[0].length;
    param.ndy = y.length;
    param.ddx = (param.y1 - param.y0) / param.ndy;
    param.ddy = (param.x1 - param.x0) / param.ndx;
    return flatten(y.map((yi, i) => yi.map((yij, j) => element_mat_to_grid(yij, i, j, param))));
}

/**
 * Create a single rectangle in a grid
 * @param {number|number[]} yij Color of cell ij 
 * @param {number} i Row 
 * @param {number} j Column
 * @param {object} param Parameters
 * @returns {object}
 */
export function element_mat_to_grid(yij = 0, i = 0, j = 0, param = {}) {
    let c0 = get_color_from_class(yij, param.c0s);
    let c1 = get_color_from_class(yij, param.c1s);
    let ip = (param.flip_y ? (param.ndy - 1 - i) : i);
    let jp = (param.flip_x ? (param.ndx - 1 - j) : j);
    let x0 = param.x0 + jp * param.ddx;
    let y0 = param.y0 + ip * param.ddy;
    return ({ type: "rect", x0: x0, y0: y0, x1: x0 + param.ddx, y1: y0 + param.ddy, class: yij, c0: c0, c1: c1, tlt: get_ij(param.tls, param.ndy - 1 - ip, jp), id: ((param.id || "-") + jp + "-" + ip) });
}

/**
 * Create list of rectangle grid
 * @param {number[][]|number[][][]} y The colors (class or probabilities)
 * @param {number[][]|number[]} x The domain
 * @returns {any}
 */
export function mat_to_heat_map(y = [[0]], x = [], param = {}) {
    param.x_lab = param.x_lab || round((is_mat(x) ? x[0] : x), 2);
    param.y_lab = param.y_lab || round((is_mat(x) ? x[1] : x), 2);
    param.tool = param.pts ? y.map((yi, i) => yi.map((yij, j) => "(" + get_i(param.x_lab, i, "") + ", " + get_i(param.y_lab, j, "") + ") : " + round(yij, 2))) : "";
    let yh = y;
    if (!is_a3(y) && param.rescale) {
        let ext = [mat_min(y), mat_max(y)];
        yh = scale_mat_by_col(y, ext, [0, 1]);
    }
    let tx0 = param.x0 || 0;
    let tx1 = param.x1 || 1;
    let ty0 = param.y0 || 0;
    let ty1 = param.y1 || 1;
    let n = n_row(yh);
    let m = n_col(yh, false, true);
    if (n <= m) {
        param.x0 = tx0;
        param.x1 = tx1;
        param.y0 = ty0 * n / m + ty1 * (m - n) / m;
        param.y1 = ty1;
    }
    else {
        param.x0 = tx0;
        param.x1 = tx1 * m / n;
        param.y0 = ty0;
        param.y1 = ty1;
    }
    let list = mat_to_grid(yh, param);
    let x0 = param.flip_x ? tx1 : tx0;
    let x1 = param.flip_x ? tx0 : tx1;
    let y0 = param.flip_y ? ty1 : ty0;
    let y1 = param.flip_y ? ty0 : ty1;
    list.push({ type: "axis", x0: x0, x1: x1, y0: y0, y1: y1, x_lab: param.x_lab, y_lab: param.y_lab, names: param.names, cts: false, dx0: 20, dy0: 20 });
    return list;
}

export function mat_to_mat_plot(y = [[0]], param = {}) {
    param.flip_y = true;
    param.rescale = true;
    if (!param.color || param.color.length != 2) param.color = ["white", "black"];
    return mat_to_heat_map(y, [], param);
}

/**
 * Convert from matrix to line plot
 * @param {number[]|number[][]} x Domain
 * @param {number[]} y Lines
 * @param {object} param Parameters
 * @returns 
 */
export function mat_to_scatter_plot(x = [[0]], y = [0], param = {}) {
    update_param(param);
    let yt = (is_mat(x) ? y : []);
    let xt = (is_mat(x) ? x : transpose([x, y]));
    if (xt[0].length != 2) xt = get_col(xt, [0, 1]);
    let xm = ext_by_col(xt, 0);
    let ym = ext_by_col(xt, 1);
    if (ym[0] == ym[1]) {
        ym[0] -= 0.01;
        ym[1] += 0.01;
    }
    let box = [[param.x0, param.x1 || 1], [param.y0, param.y1 || 1]];
    let xp = scale_mat_by_col(xt, [xm, ym], box);
    let tool = xt.map((xi, i) => get_i(yt, i, 0) + ": (" + round(xi[0], 2) + ", " + round(xi[1], 2) + ")");
    let objects = mat_to_points(xp, yt, { sp: param.sp || "cir", c0: param.c0s, tlt: tool, dx0: param.dx0 });
    objects.push({ type: "axis", x0: box[0][0], x1: box[0][1], y0: box[1][0], y1: box[1][1], x_lab: round(seq(xm[0], xm[1], 0, 10), 2), y_lab: round(seq(ym[0], ym[1], 0, 10), 2), names: param.names, cts: true, dx0: 20, dy0: 20, bd0: to_bound([xm, ym]), bd1: to_bound(box) });
    return objects;
}

/**
 * Convert from matrix to line plot
 * @param {number[]} x Domain
 * @param {number[]|number[][]} y Lines
 * @param {object} param Parameters
 * @returns 
 */
export function mat_to_line_plot(x = [0], y = [0], param = {}) {
    update_param(param);
    let yt = (is_mat(y) ? y : [y]);
    let xt = (x.length == yt[0].length ? x : seq(0, yt[0].length - 1, 1));
    let ym = ext(yt);
    let xm = ext(xt);
    let box = [[param.x0, param.x1 || 1], [param.y0, param.y1 || 1]];
    let yp = yt.map(yi => scale_vec(yi, ym, box[1]));
    let xp = scale_vec(xt, xm, box[0]);
    let tool = yt.map((yti, i) => yti.map((ytt, j) => "(" + (i + 1) + ", " + round(xt[j], 2) + ", " + round(ytt, 2) + ")"));
    let objects = mat_to_lines([xp, ...yp], { sp: param.sp, c0: param.c0s, c1: param.c1s, tlt: tool, t0: param.t0 });
    objects.push({ type: "axis", x0: box[0][0], x1: box[0][1], y0: box[1][0], y1: box[1][1], x_lab: round(seq(xm[0], xm[1], 0, Math.min(xt.length, get_size("x_tick"))), 2), y_lab: round(seq(ym[0], ym[1], 0, get_size("y_tick")), 2), names: param.names, cts: true, dx0: 20, dy0: 20, bd0: to_bound([xm, ym]), bd1: to_bound(box) });
    return objects;
}

/**
 * Convert from matrix to line plot
 * @param {function|function[]} f The function
 * @param {number} a From
 * @param {number} b To
 * @param {number} n Discrete
 * @param {object} param Parameters
 * @returns 
 */
export function fun_to_line_plot(f = x => x, a = 0, b = 1, n = 100, param = {}) {
    update_param(param);
    let xt = seq(a, b, 0, n || 100);
    let yt = [];
    if (is_vec(f)) xt.forEach(xi => yt.push(f.map(fi => fi(xi))));
    else {
        let ytt = [];
        for (let xi of xt) {
            ytt = f(xi);
            yt.push(is_vec(ytt) ? ytt : [ytt]);
        }
    }
    let m = yt[0].length;
    let rm = false;
    for (let i = xt.length - 1; i >= 0; i--) {
        rm = false;
        for (let j = 0; j < m; j++) {
            if (isNaN(yt[i][j])) rm = true;
        }
        if (rm) {
            xt.splice(i, 1);
            yt.splice(i, 1);
        }
    }
    return mat_to_line_plot(xt, transpose(yt), param);
}

/**
 * Convert from matrix to bar chart
 * @param {number[]|number[][]} pt Bars
 * @param {object} param Parameters
 * @returns 
 */
export function mat_to_bar_chart(pt = [0], param = {}) {
    update_param(param);
    let bar = ((param.hist && !is_mat(pt)) ? hist(pt) : pt);
    let n = bar.length;
    let dx = 1 / (n + 1);
    let o_max = mat_max(bar);
    let max = (param.y_max ? param.y_max : o_max * 1.1);
    let objects = [];
    let w = param.x_lab ? 0.25 : 0.5;
    let x_lab = param.x_lab || seq(0, n - 1, 1);
    let ptl = "";
    if (is_mat(bar)) {
        let dy = 0;
        let m = 0;
        let y_lab;
        let nc = n_col(bar, false, true);
        if (!param.c1s || param.c1s.length < nc) param.c1s = color_seq("red", "blue", nc, 1);
        for (let i = 0; i < n; i++) {
            m = bar[i].length;
            y_lab = param.y_lab || seq(0, m - 1, 1);
            for (let j = 0; j < m; j++) {
                dy = 2 * w * dx / m;
                ptl = param.pts ? "(" + get_i(x_lab, i, "" + i) + ", " + get_i(y_lab, j, "" + j) + ", " + round(bar[i][j], 2) + ")" : "";
                objects.push({ type: "rect", x0: (i + 1) * dx + (j - m / 2) * dy, x1: (i + 1) * dx + (j - m / 2 + 1) * dy, y0: 0, y1: bar[i][j] / o_max, col: get_i(param.c1s, j), tool: ptl, id: param.id || "" + i + "," + j });
            }
        }
    }
    else {
        for (let i = 0; i < n; i++) {
            ptl = param.pts ? "(" + get_i(x_lab, i, "" + i) + ", " + round(bar[i], 2) + ")" : "";
            objects.push({ type: "rect", x0: (i + 1 - w) * dx, x1: (i + 1 + w) * dx, y0: 0, y1: bar[i] / o_max, col: param.c1 || "blue", tool: ptl, id: param.id || "" + i });
        }
    }
    objects.push({ type: "axis", x0: 0, x1: 1, y0: 0, y1: max / o_max, x_lab: ["", ...x_lab, ""], y_lab: round(seq(0, max, 0, 5), 2), names: param.names, cts: true, dx0: 20, dy0: 20 });
    return objects;
}

/**
 * Convert from matrix to bar chart
 * @param {number[][]} pt Bars
 * @param {object} param Parameters
 * @returns 
 */
export function mat_to_line_three(pt = [[0]], param = {}) {
    update_param(param);
    let n = pt.length;
    let m = n_col(pt, false, true);
    let dx = 1 / (n - 1);
    let dy = 1 / (m - 1);
    let o_max = mat_max(pt);
    let max = (param.y_max ? param.y_max : o_max * 1.1);
    let objects = [];
    let ptl = "";
    let x_lab = param.x_lab || seq(0, n - 1, 1);
    let y_lab = param.y_lab || seq(0, m - 1, 1);
    objects.push({ type: "camera", x0: 1.65, y0: 1.65, z0: 1.35 });
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            if (i < n - 1) objects.push({ type: "line", x0: i * dx, x1: (i + 1) * dx, y0: j * dy, y1: j * dy, z0: pt[i][j] / max, z1: pt[i + 1][j] / max, thick: 0.005, c1: get_i(param.c1s, i, "black") });
            if (j < m - 1) objects.push({ type: "line", x0: i * dx, x1: i * dx, y0: j * dy, y1: (j + 1) * dy, z0: pt[i][j] / max, z1: pt[i][j + 1] / max, thick: 0.005, c1: get_i(param.c1s, i, "black") });
            if (param.sp) {
                ptl = param.pts ? "(" + get_i(x_lab, i, "" + i) + ", " + get_i(y_lab, j, "" + j) + ", " + round(pt[i][j], 2) + ")" : "";
                objects.push({ type: "sphere", x: i * dx, y: j * dy, z: pt[i][j] / max, r: 0.015, c1: get_i(param.c1s, i, "black"), tlt: ptl });
            }
        }
    }
    objects.push({ type: "axes", x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1, c1: "black", x_lab: param.x_lab, y_lab: param.y_lab, z_lab: round(seq(0, max, 0, 5), 2), names: param.names, cts: true });
    return objects;
}

/**
 * Convert from matrix to bar chart
 * @param {number[][]} pt Bars
 * @param {object} param Parameters
 * @returns 
 */
export function mat_to_bar_chart_three(pt = [[0]], param = {}) {
    update_param(param);
    let o_max = mat_max(pt);
    let max = (param.y_max ? param.y_max : o_max * 1.1);
    let objects = [];
    objects.push({ type: "camera", x0: 1.65, y0: 1.65, z0: 1.35 });
    objects.push(...mat_to_bars(pt, param));
    objects.push({ type: "axes", x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1, c1: ["red", "green", "blue"], x_lab: param.x_lab, y_lab: param.y_lab, z_lab: round(seq(0, max, 0, 5), 2), names: param.names, cts: false });
    return objects;
}

export function mat_to_bars(pt = [[0]], param = {}) {
    let n = pt.length;
    let m = n_col(pt, false, true);
    let dx = 1 / Math.max(n, m);
    let dy = 1 / Math.max(n, m);
    let objects = [];
    let o_max = mat_max(pt);
    let max = (param.y_max ? param.y_max : o_max * 1.1);
    let ptl = "";
    let w = param.dx0 || 0;
    let x_lab = param.x_lab || seq(0, n - 1, 1);
    let y_lab = param.y_lab || seq(0, m - 1, 1);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < pt[i].length; j++) {
            ptl = param.pts ? "(" + get_i(x_lab, i, "" + i) + ", " + get_i(y_lab, j, "" + j) + ", " + round(pt[i][j], 2) + ")" : "";
            objects.push({ type: "cube", x0: (i + w) * dx, x1: (i + 1 - w) * dx, y0: (j + w) * dy, y1: (j + 1 - w) * dy, z0: 0, z1: pt[i][j] / max, c0: get_ij(param.c1s, i, j, "black"), c1: get_ij(param.c1s, i, j, "black"), tlt: ptl });
        }
    }
    return objects;
}

/**
 * Map x from a to b, returns the first one found or def
 * @param {any} x Vector or matrix
 * @param {any[]} a Search
 * @param {any[]} b New value
 * @param {any} def The default
 */
export function map_if(x = [], a = [], b = [], def = "") {
    if (is_vec(x)) return x.map(xi => map_if(xi, a, b, def));
    else {
        let n = Math.min(a.length, b.length);
        for (let i = 0; i < n; i++) {
            if (x == a[i]) return b[i];
        }
        return def;
    }
}

/**
 * Convert matrix to node and edge objects
 * @param {number[][]} graph The graph
 * @param {number} root The root
 * @param {string[]} name The node labels
 * @param {string[][]} label The edge labels
 * @param {boolean} balance Whether to balance the tree
 * @returns {any}
 */
export function mat_to_tree(mat = [[0]], root = 0, name = [""], label = [[""]], balance = false) {
    let graph = clone(mat);
    let depth = max_depth(graph, root);
    let n = graph.length;
    let counts = rep(-1, n, 2);
    let levels = rep(0, n);
    reorder_tree(graph, root);
    get_counts(graph, root, balance ? 2 : -1, counts, levels);
    let pos = rep(0, n, 2);
    for (let i in counts) {
        if (counts[i][0] < 0) {
            pos[i][0] = Number.POSITIVE_INFINITY;
            pos[i][1] = Number.POSITIVE_INFINITY;
        }
        else {
            if (levels[counts[i][0]] == 1) pos[i][0] = 0.5;
            else pos[i][0] = counts[i][1] / (levels[counts[i][0]] - 1);
            if (depth) pos[i][1] = (depth - counts[i][0]) / depth;
            else pos[i][1] = 0.5;
        }
    }
    pos = mat_add(pos, rep(1, n, 2), 2, -1);
    let mxp = max_by_col(pos);
    let mnp = min_by_col(pos);
    let cp = vec_add(mxp, mnp, 0.5, 0.5);
    let rg = Math.max(...vec_add(mxp, mnp, 0.5, -0.5));
    let nodes = mat_to_digraph(graph, name, label, pos);
    let box = { x0: cp[0] - rg, x1: cp[0] + rg, y0: cp[1] - rg, y1: cp[1] + rg, c0: "rgba(0, 0, 0, 0)", c1: "rgba(0, 0, 0, 0)" };
    return [...nodes, box];
}

/**
 * Generate hidden Markov model diagram
 * @param {number[]|string[]} initial
 * @param {number[][]|string[][]} transition
 * @param {number[][]|string[][]} observation
 * @returns {any}
 */
export function prob_to_hmm(initial = [], transition = [[]], observation = [[]]) {
    let nt = transition.length;
    let no = observation[0].length;
    let total = 1 + nt + nt * no;
    let graph = rep(0, total, total);
    let names = rep("", total);
    let pos = rep(0, total);
    names[0] = "i_0";
    pos[0] = [0.5, 1];
    for (let i = 0; i < nt; i++) {
        graph[0][1 + i] = initial[i];
        names[i + 1] = "s_" + i;
        pos[i + 1] = [i / (nt - 1), 0.5];
    }
    for (let i = 0; i < nt; i++) {
        for (let j = 0; j < nt; j++) graph[1 + i][1 + j] = transition[i][j];
    }
    for (let i = 0; i < nt; i++) {
        for (let j = 0; j < no; j++) {
            graph[1 + i][1 + nt + no * i + j] = observation[i][j];
            names[1 + nt + no * i + j] = "o_" + j;
            pos[1 + nt + no * i + j] = [(no * i + j) / (nt * no - 1), 0];
        }
    }
    pos = pos.map(pi => [pi[0] * 2 - 1, pi[1] * 2 - 1]);
    return mat_to_digraph(graph, names, graph, pos);
}

/**
 * Generate neural network diagram
 * @param {number[][][]|string[][][]} weights The neural networks 
 * @returns {any}
 */
export function weights_to_nn(weights = [[[]]], thickness = false, node_param = {}, edge_param = {}) {
    let layer = weights.length;
    let units = weights.map(w => w[0].length + 1);
    units.unshift(weights[0].length);
    units[units.length - 1]--;
    let total = vec_sum(units);
    let graph = rep(0, total, total);
    let label = rep("", total, total);
    let names = rep("", total);
    let pos = rep(0, total);
    let lot = total > 20;
    let c_total = 0;
    for (let i = 0; i < units[0]; i++) {
        names[i] = lot ? "" : "x_i" + (i + 1);
        pos[i] = [0, i / (units[0] - 1)];
    }
    names[units[0] - 1] = lot ? "" : "1";
    for (let i = 0; i < layer; i++) {
        let cu = c_total + units[i];
        for (let j = 0; j < units[i + 1]; j++) {
            for (let k = 0; k < units[i]; k++) {
                if (i == layer - 1 || j < units[i + 1] - 1) {
                    let cx = c_total + k;
                    let cy = cu + j;
                    graph[cx][cy] = thickness ? get_ij(weights[i], k, j) : 1;
                    label[cx][cy] = (lot || thickness) ? "" : String(get_ij(weights[i], k, j));
                }
            }
            names[cu + j] = lot ? "" : ("a_i" + (units[i + 1] > 1 ? (j + 1) : "") + "^(" + (i + 1) + ")");
            pos[cu + j] = [i + 1, units[i + 1] > 1 ? j / (units[i + 1] - 1) : 0.5];
        }
        if (i < layer - 1) names[cu + units[i + 1] - 1] = lot ? "" : "1";
        c_total += units[i];
    }
    if (!edge_param.tsz) edge_param.tsz = get_size("node");
    return mat_to_digraph(graph, names, label, pos, thickness, false, false, node_param, edge_param);
}


/**
 * Convert the adjacency matrix to a list of nodes and edges
 * @param {string[][]} label The names of edges
 * @returns {any}
 */
export function mat_to_grid_graph(label = [[]]) {
    let list = [];
    let cr = 0.2;
    for (let y = 0; y < label.length; y++) {
        for (let x = 0; x < label[y].length; x++) {
            let cur = y * label.length + x;
            list.push({ type: "node", x: x, y: -y, r: cr, name: get_ij(label, y, x, "" + cur), id: String(cur) });
            if (x > 0) list.push({ type: "edge", und: true, x0: x, y0: -y, x1: x - 1, y1: -y, a: 0, r0: cr, r1: cr, id: cur + "-" + (y * label.length + x - 1) });
            if (y > 0) list.push({ type: "edge", und: true, x0: x, y0: -y, x1: x, y1: -y + 1, a: 0, r0: cr, r1: cr, id: cur + "-" + ((y - 1) * label.length + x) });
        }
    }
    return list;
}

/**
 * Parent list to adjacency matrix
 * @param {number[]} tree Parent list
 * @returns {number[][]}
 */
export function tree_to_graph(tree = []) {
    let n = tree.length;
    let graph = rep(0, n, n);
    for (let i = 0; i < n; i++) {
        if (tree[i] >= 0) {
            graph[tree[i]][i] = 1;
        }
    }
    return graph;
}

export function is_sym_mat(mat) {
    let n = mat.length;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (mat[i][j] != mat[j][i]) return false;
        }
    }
    return true;
}

/**
 * Convert the adjacency matrix to a list of nodes and edges
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {string[]|number[]} name The names of the nodes
 * @param {string[][]|number[][]} label The names of edges
 * @param {number[][]} pos The positions of the nodes
 * @param {boolean} thickness Whether to show thickness
 * @returns {any}
 */
export function mat_to_digraph(graph = [[0]], name = [], label = [[""]], pos = [[0, 0]], thickness = false, color = false, three = false, node_param = {}, edge_param = {}) {
    let list = [];
    let cr = 0.1;
    let n = graph.length;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let x = [];
    let y = [];
    let z = [];
    let id = [];
    let mx = 1;
    let mn = 0;
    let clr = "black";
    let nm = "";
    let sz = rep(cr, n);
    let und = is_sym_mat(graph);
    let wgt = mat_max(graph) > 1 || mat_min(graph) < 0;
    if (thickness) {
        mx = mat_max(graph);
        mn = mat_min(graph);
    }
    for (let i = 0; i < n; i++) {
        if (pos.length == n) {
            cx = pos[i][0];
            cy = pos[i][1];
            cz = pos[i][2] || 0;
        }
        else {
            let ca = 2 * Math.PI * i / n;
            cx = Math.cos(ca);
            cy = Math.sin(ca);
            cz = 0;
        }
        x.push(cx);
        y.push(cy);
        z.push(cz);
        id.push(String(i));
    }
    for (let i = 0; i < n; i++) {
        nm = get_i(name, i, "" + i);
        sz[i] = ((Math.floor((nm.length || 0) / 5) + 1) * cr); // TODO need to find a better relation between font size
        for (let j = 0; j < n; j++) {
            if (i != j && (Math.abs(graph[i][j]) > 0 || Math.abs(graph[j][i]) > 0)) sz[i] = Math.min(sz[i], dist([x[i], y[i]], [x[j], y[j]]) / 4);
        }
        if (node_param.dx) sz[i] = 0.5 * node_param.dx;
        if (color) clr = get_color_from_class(Number(get_i(name, i, 0)), ["red", "blue"]);
        if (isFinite(x[i]) && isFinite(y[i])) {
            list.push({ type: "node", x: x[i], y: y[i], z: z[i], r: sz[i], name: nm, id: String(i), c0: clr, c1: three ? clr : "", ...node_param });
        }
    }
    let start = 0;
    let thick = three ? 0.01 : 1;
    for (let i = 0; i < n; i++) {
        start = und ? i : 0;
        for (let j = start; j < n; j++) {
            if (Math.abs(graph[i][j]) > 0 && isFinite(x[i]) && isFinite(y[i])) {
                let angle = 0;
                if (i == j) angle = 90;
                else if (!und && Math.abs(graph[j][i]) > 0) angle = 45;
                if (color) clr = get_color_from_class(Number(get_ij(label, i, j, 0)), ["red", "blue"]);
                else if (thickness) clr = graph[i][j] > 0 ? "red" : "blue";
                if (i != j || !three) {
                    if (thickness) thick = scale_to(Math.abs(graph[i][j]), 0, Math.max(Math.abs(mx), Math.abs(mn)), 0, 1) * (three ? 0.01 : 1);
                    list.push({ type: "edge", x0: x[i], y0: y[i], z0: z[i], x1: x[j], y1: y[j], z1: z[j], ang: angle, r0: sz[i], r1: sz[j], id: id[i] + "-" + id[j], t0: thick, name: get_str((wgt && !thickness) ? get_ij(graph, i, j) : get_ij(label, i, j)), c0: clr, c1: clr, und: und, ...edge_param });
                }
            }
        }
    }
    return list;
}

export function digraph_node_size(obj, r = 1) {
    for (let o of obj) {
        if (o.type == "node") o.dx = r * 2;
        else if (o.type == "edge") {
            o.dx0 = r;
            o.dx1 = r;
        }
    }
}

export function update_bound(bd, p) {
    let x = p.x;
    let y = p.y;
    if (x < bd.min_x) bd.min_x = x;
    else if (x > bd.max_x) bd.max_x = x;
    if (y < bd.min_y) bd.min_y = y;
    else if (y > bd.max_y) bd.max_y = y;
    bd.x = x;
    bd.y = y;
    return bd;
}

/**
 * Get (x, y) Cartesian system coordinate (not inverted y coordinate)
 * @param {any} cvs The canvas
 * @param {any} evt The event
 * @param {boolean} three Whether its a three canvas
 * @returns {any}
 */
export function get_mouse(cvs, evt, three = false) {
    let x = 0;
    let y = 0;
    if (three) {
        x = (evt.offsetX / cvs.clientWidth) * 2 - 1;
        y = - (evt.offsetY / cvs.clientHeight) * 2 + 1;
    }
    else {
        let box = cvs.getBoundingClientRect();
        x = (evt.clientX - box.left) * cvs.width / box.width;
        y = cvs.height - (evt.clientY - box.top) * cvs.height / box.height;
    }
    return { x: x, y: y };
}

// TODO add multi touch
// Synchronize touch and mouse
export function sync_touch(cv) {
    cv.addEventListener("touchstart", function (e) {
        let touch = e.touches[0];
        let mouseEvent = new MouseEvent("mousedown", { clientX: touch.clientX, clientY: touch.clientY, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey });
        cv.dispatchEvent(mouseEvent);
    }, { passive: true });
    cv.addEventListener("touchend", function (e) {
        let touch = e.changedTouches[0];
        let mouseEvent = new MouseEvent("mouseup", { clientX: touch.clientX, clientY: touch.clientY, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey });
        cv.dispatchEvent(mouseEvent);
    }, { passive: true });
    cv.addEventListener("touchmove", function (e) {
        let touch = e.touches[0];
        let mouseEvent = new MouseEvent("mousemove", { clientX: touch.clientX, clientY: touch.clientY, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey });
        cv.dispatchEvent(mouseEvent);
    }, { passive: true });
    document.body.addEventListener("touchstart", function (e) {
        if (e.target == cv) e.preventDefault();
    }, { passive: false });
    document.body.addEventListener("touchend", function (e) {
        if (e.target == cv) e.preventDefault();
    }, { passive: false });
    document.body.addEventListener("touchmove", function (e) {
        if (e.target == cv) e.preventDefault();
    }, { passive: false });
}

// Convert point (x, y) to [x, y]
export function point_to_str(p = { x: 0, y: 0 }) {
    return "[" + p.x + ", " + p.y + "]";
}

// Convert all points to [x, y] in a list
export function points_to_str(ps = [{ x: 0, y: 0 }]) {
    return ps.map(point_to_str).reduce((x, y) => x + ", " + y);
}

/**
 * Get the node list from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_node_list_from_objects(objects = [{ type: "none" }]) {
    let list = [];
    let found = false;
    for (let o of objects) {
        if (o.type == "node") {
            if (!found && o.initial != undefined) {
                list.unshift(o.id);
                found = true;
            }
            else list.push(o.id);
        }
    }
    return list;
}

/**
 * Get the initial node from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_start_from_objects(objects = [{ type: "none" }]) {
    for (let o of objects) {
        if (o.type == "node" && o.initial != undefined) return o.id;
    }
}

/**
 * Get the accepting node from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_end_from_objects(objects = [{ type: "none" }]) {
    let end = [];
    for (let o of objects) {
        if (o.type == "node" && o.accept != undefined) end.push(o.id);
    }
    return end;
}

/**
 * Get the data set from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_mat_from_objects(objects = [{ type: "none" }]) {
    let list = objects.filter(o => starts_with(o.type, ["point", "pt"]));
    return list.map(p => [p.x, p.y]);
}

/**
 * Get the labels from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_label_from_objects(objects = [{ type: "none" }]) {
    let list = objects.filter(o => starts_with(o.type, ["point", "pt"]));
    return list.map(p => p.class || 0);
}

/**
 * Get the adjacency matrix from the object list
 * @param {object[]} objects List of objects
 * @param {boolean} selected Only output selected nodes
 * @returns {number[][]}
 */
export function get_graph_from_objects(objects = [{ type: "none" }], selected = false) {
    let list = get_node_list_from_objects(objects);
    let n = list.length;
    let g = rep(0, n, n);
    for (let o of objects) {
        if (o.type == "edge") {
            let ids = o.id.split("-");
            if (!selected || o.sel) g[list.indexOf(ids[0])][list.indexOf(ids[1])] = 1;
        }
        else if (selected && o.type == "node") {
            if (o.sel) g[list.indexOf(o.id)][list.indexOf(o.id)] = 1;
        }
    }
    return g;
}

/**
 * Get the list of selected object names from the object list
 * @param {any[]} objects List of objects
 * @returns {any}
 */
export function get_selected_from_objects(objects = [{ type: "none" }]) {
    let selected = objects.filter(o => o.sel);
    return selected.map(v => v.name || v.id || "");
}


/**
 * Return the bounding box {min_x, min_y, max_x, max_y} of the object
 * @param {object|object[]} item One object
 * @param {boolean} three Whether it is 3D
 * @returns {any}
 */
export function get_bounding_box(item = [], three = false) {
    if (is_vec(item)) {
        let bound = item.map(i => get_bounding_box(i, three));
        return combine_bounding_box(bound, null, three);
    }
    else {
        update_param(item);
        let bound = { min_x: Math.min(item.x0, item.x1), min_y: Math.min(item.y0, item.y1), max_x: Math.max(item.x0, item.x1), max_y: Math.max(item.y0, item.y1) };
        if (three) {
            bound.min_z = Math.min(item.z0, item.z1);
            bound.max_z = Math.max(item.z0, item.z1);
        }
        return bound;
    }
}

/**
 * Update the object from the b0 bounding box to the b1 bounding box
 * @param {any} item One object
 * @param {any} b0 Original bounding box
 * @param {any} b1 New bounding box
 * @param {boolean} three Whether the canvas is 3D
 * @returns {any}
 */
export function scale_bounding_box(item = { type: "none" }, b0 = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, b1 = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, three = false) {
    if (is_vec(item)) item.forEach(i => scale_bounding_box(i, b0, b1, three));
    else {
        update_param(item);
        item.xc = scale_to(item.xc, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.yc = scale_to(item.yc, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.x0 = scale_to(item.x0, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.y0 = scale_to(item.y0, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.x1 = scale_to(item.x1, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.y1 = scale_to(item.y1, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.x2 = scale_to(item.x2, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.y2 = scale_to(item.y2, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.x3 = scale_to(item.x3, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.y3 = scale_to(item.y3, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.dx = scale_length_to(item.dx, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.dy = scale_length_to(item.dy, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.dx0 = scale_length_to(item.dx0, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.dy0 = scale_length_to(item.dy0, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.dx1 = scale_length_to(item.dx1, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
        item.dy1 = scale_length_to(item.dy1, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        item.x = item.xc;
        item.y = item.yc;
        if (three) {
            item.zc = scale_to(item.zc, b0.min_z, b0.max_z, b1.min_z, b1.max_z);
            item.z0 = scale_to(item.z0, b0.min_z, b0.max_z, b1.min_z, b1.max_z);
            item.z1 = scale_to(item.z1, b0.min_z, b0.max_z, b1.min_z, b1.max_z);
            item.dz = scale_length_to(item.dz, b0.min_z, b0.max_z, b1.min_z, b1.max_z);
            item.z = item.zc;
        }
        item.sc0 = [[b0.min_x, b0.max_x], [b0.min_y, b0.max_y], [b0.min_z || 0, b0.max_z || 0]];
        item.sc1 = [[b1.min_x, b1.max_x], [b1.min_y, b1.max_y], [b1.min_z || 0, b1.max_z || 0]];
    }
}

/**
 * Scale the objects to the bounding box
 * @param {object[]} list List of objects
 * @param {string} canvas The canvas
 * @param {number} border The border
 * @param {boolean} three Whether the canvas is 3D
 * @returns {any}
 */
export function scale_to_canvas(list = [{ type: "none" }], canvas = "canvas", border = -1, three = false, aspect = false) {
    let list_bounds = get_object_by_type(list, "scale", true);
    let bounds;
    if (list_bounds) bounds = list_bounds.bd0;
    else {
        let obj = get_canvas_objects(canvas);
        let obj_bounds = get_object_by_type(obj, "scale", true);
        if (obj_bounds) bounds = obj_bounds.bd0;
        else bounds = get_bounding_box(list, three);
    }
    let canvas_bounds;
    if (list_bounds) canvas_bounds = list_bounds.bd1;
    else {
        canvas_bounds = get_canvas_bounding_box(canvas, border, three);
        if (aspect) {
            let dx = bounds.max_x - bounds.min_x;
            let dy = bounds.max_y - bounds.min_y;
            let cx = canvas_bounds.max_x - canvas_bounds.min_x;
            let cy = canvas_bounds.max_y - canvas_bounds.min_y;
            if (dx != 0 && dy != 0) {
                let s = Math.min(cx / dx, cy / dy);
                canvas_bounds.max_x = canvas_bounds.min_x + dx * s;
                canvas_bounds.max_y = canvas_bounds.min_y + dy * s;
            }
        }
        list.push({ type: "scale", bd0: bounds, bd1: canvas_bounds });
        //obj.push({ type: "scale", bd0: bounds, bd1: canvas_bounds });
    }
    scale_bounding_box(list, bounds, canvas_bounds, three);
}

/**
 * Scale the objects to the bounding box
 * @param {object[]} list List of objects
 * @param {string} canvas The canvas
 * @param {number} border The border
 * @param {boolean} three Whether the canvas is 3D
 * @returns {any}
 */
export function scale_to_axis(list = [{ type: "none" }], canvas = "canvas", border = -1, three = false, aspect = false) {
    let obj = get_canvas_objects(canvas);
    let axis = get_object_by_type(obj, "axis", true);
    if (axis && axis.bd0 && axis.bd1) {
        scale_bounding_box(list, axis.bd0, axis.bd1, three);
        if (!three) scale_bounding_box(list, axis.bd1, to_bound(axis.x0, axis.x1, axis.y0, axis.y1));
        // TODO Fix this to work for three.
    }
}

/**
 * Scale a point back to original scale
 * @param {number[]} point The point
 * @param {object[]} objects The canvas
 * @returns 
 */
export function scale_out_canvas(point = [0, 0], objects = [{ type: "" }]) {
    let pt = pt_to_vec(point);
    let scale = get_object_by_type(objects, "scale", true);
    let ptn = pt;
    if (scale) {
        let bd0 = scale.bd0;
        let bd1 = scale.bd1;
        ptn[0] = scale_to(pt[0], bd1.min_x, bd1.max_x, bd0.min_x, bd0.max_x);
        ptn[1] = scale_to(pt[1], bd1.min_y, bd1.max_y, bd0.min_y, bd0.max_y);
        if (ptn.length > 2) ptn[2] = scale_to(pt[2], bd1.min_z, bd1.max_z, bd0.min_z, bd0.max_z);
    }
    return ptn;
}

export function scale_line_by_bounding_box(line = [{ x: 0, y: 0 }], b0 = to_bound([0, 1]), b1 = to_bound([0, 1])) {
    if (b0 && b1) {
        for (let li of line) {
            li.x = scale_to(li.x, b0.min_x, b0.max_x, b1.min_x, b1.max_x);
            li.y = scale_to(li.y, b0.min_y, b0.max_y, b1.min_y, b1.max_y);
        }
    }
}

export function round_line(line = [{ x: 0, y: 0 }], by = 0.1) {
    let n = Math.ceil(-Math.log(by) / Math.log(10));
    for (let li of line) {
        li.x = round(li.x - li.x % by, n);
        li.y = round(li.y - li.y % by, n);
    }
}

/**
 * Check if something is bounding box
 * @param {object} a The bounding box
 * @param {boolean} three Whether the canvas is 3D
 * @returns 
 */
export function is_bounding_box(a = {}, three = false) {
    let check = a.min_x != undefined && a.min_y != undefined && a.max_x != undefined && a.max_y != undefined;
    if (three) check = check && a.min_z != undefined && a.max_z != undefined;
    return check;
}

/**
 * Get combined bounding boxes
 * @param {object|object[]} a The first bounding box
 * @param {object} b The second bounding box
 * @param {boolean} three Whether the canvas is 3D
 * @param {boolean} fast Whether there are only two items
 * @returns {any}
 */
export function combine_bounding_box(a = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, b = { min_x: 0, min_y: 0, max_x: 1, max_y: 1 }, three = false, fast = false) {
    if (!fast && Array.isArray(a)) return a.reduce((i, c) => combine_bounding_box(i, c, three, true), {});
    else {
        if (!is_bounding_box(a, three)) return b;
        else if (!is_bounding_box(b, three)) return a;
        else if (three) return { min_x: Math.min(a.min_x, b.min_x), min_y: Math.min(a.min_y, b.min_y), min_z: Math.min(a.min_z, b.min_z), max_x: Math.max(a.max_x, b.max_x), max_y: Math.max(a.max_y, b.max_y), max_z: Math.max(a.max_z, b.max_z) };
        else return { min_x: Math.min(a.min_x, b.min_x), min_y: Math.min(a.min_y, b.min_y), max_x: Math.max(a.max_x, b.max_x), max_y: Math.max(a.max_y, b.max_y) };
    }
}

/**
 * Get the bounding box of the canvas
 * @param {any} canvas The canvas
 * @param {number} border The border
 * @param {boolean} three Whether the Canvas is 3D
 * @returns {any}
 */
export function get_canvas_bounding_box(canvas = "", border = -1, three = false) {
    if (three) {
        if (border < 0) border = 0.2;
        return { min_x: -1 + border, min_y: -1 + border, min_z: -1 + border, max_x: 1 - border, max_y: 1 - border, max_z: 1 - border };
    }
    else {
        canvas = field_name(canvas, false);
        let cvs = get_elem(canvas);
        if (!cvs) return { min_x: 0, min_y: 0, max_x: 1, max_y: 1 };
        let w = get_global("width", canvas, 0) || cvs.width;
        let h = get_global("height", canvas, 0) || cvs.height;
        if (border < 0) border = Math.min(w, h) * 0.1;
        else if (border < 1) border = Math.min(w, h) * border;
        return { min_x: 0 + border, min_y: 0 + border, max_x: w - border, max_y: h - border };
    }
}

/**
 * Create a bounding box object
 * @param {number|number[]|number[][]} a min x or (min x, max x) or ((min x, max x), (min y, max y))
 * @param {number|number[]} b max x or (min y, max y)
 * @param {number} c min y
 * @param {number} d max y
 * @param {boolean} row By row
 * @returns {any}
 */
export function to_bound(a = 0, b = 1, c = 0, d = 1, row = true) {
    if (is_mat(a)) return row ? { min_x: a[0][0], max_x: a[0][1], min_y: a[1][0], max_y: a[1][1] } : { min_x: a[0][0], max_x: a[1][0], min_y: a[0][1], max_y: a[1][1] };
    else if (is_vec(a) && is_vec(b)) return row ? { min_x: a[0], max_x: a[1], min_y: b[0], max_y: b[1] } : { min_x: a[0], max_x: b[0], min_y: a[1], max_y: b[1] };
    else return { min_x: a, max_x: b, min_y: c, max_y: d };
}

/**
 * Count the number of objects with obj.type = t
 * @param {object[]} list The list
 * @param {any} t Value
 * @returns {number}
 */
export function count_object_by_type(list = [], t = 0) {
    return count_object_by_value(list, "type", t);
}

/**
 * Count the number of objects with obj.t = v
 * @param {object[]} list The list
 * @param {string} t Parameter name
 * @param {any} v Value
 * @returns {number}
 */
export function count_object_by_value(list = [], t = "", v = 0) {
    return list.reduce((s, i) => i[t] == v ? s + 1 : s, 0);
}

/**
 * Set the obj.nt = nv if obj.type = t
 * @param {object[]} list The list
 * @param {string} t Value
 * @param {string} nt Parameter name to change
 * @param {any} nv Value
 * @returns {any}
 */
export function set_object_by_type(list = [], t = "", nt = "", nv = [0]) {
    set_object_by_value(list, "type", t, nt, nv);
}

/**
 * Set the obj.nt = nv if obj.t = v
 * @param {object[]} list The list
 * @param {string} t Parameter name
 * @param {any} v Value
 * @param {string} nt Parameter name to change
 * @param {any} nv Value
 * @returns {any}
 */
export function set_object_by_value(list = [], t = "", v = 0, nt = "", nv = [0]) {
    for (let i = list.length - 1; i >= 0; i--) {
        if ((!list[i][t] && !v) || list[i][t] == v) list[i][nt] = (is_vec(nv) ? get_i(nv, i) : nv);
    }
}

/**
 * Get the if obj.type = t TODO accept multiple types
 * @param {object[]} list The list
 * @param {string|string[]} t Value
 * @param {boolean} first Only return the first
 * @returns {any}
 */
export function get_object_by_type(list = [], t = "", first = false) {
    return get_object_by_value(list, "type", t, first);
}

/**
 * Get the if obj.t = v
 * @param {object[]} list The list
 * @param {string} t Parameter name
 * @param {any} v Value
 * @param {boolean} first Only return the first (the one on top)
 * @returns {any}
 */
export function get_object_by_value(list = [], t = "", v = "", first = false) {
    let obj = [];
    let vv = is_vec(v) ? v : [v];
    for (let i = list.length - 1; i >= 0; i--) {
        for (let vi of vv) {
            if ((!list[i][t] && !vi) || list[i][t] == vi) {
                if (first) return list[i];
                else obj.push(list[i]);
            }
        }
    }
    return first ? null : obj;
}

/**
 * Remove objects in the list
 * @param {object[]} list The list
 * @param {string} t Type name
 * @returns {any}
 */
export function remove_object_by_type(list = [], t = "") {
    remove_object_by_value(list, "type", t);
}

/**
 * Remove objects in the list
 * @param {object[]} list The list
 * @param {string} t Property
 * @param {any} v The value
 * @returns {any}
 */
export function remove_object_by_value(list = [], t = "", v = 0) {
    let re = [];
    let vv = is_vec(v) ? v : [v];
    for (let i = list.length - 1; i >= 0; i--) {
        for (let vi of vv) {
            if ((!list[i][t] && !vi) || list[i][t] == vi) re.push(...list.splice(i, 1));
        }
    }
    return re;
}

export function highlight_point(list = [], d = "") {
    for (let i of list) {
        if (i.id == d) i.col = "black";
    }
}

/**
 * Get the list of objects associated with canvas
 * @param {string} canvas The name of the canvas
 * @returns {any}
 */
export function get_canvas_objects(canvas = "canvas") {
    return get_global("objects", field_name(canvas, false), []);
}

/**
 * Set the list of objects associated with canvas to objects
 * @param {string} canvas The name of the canvas
 * @param {any[]} objects The objects
 * @returns {any}
 */
export function set_canvas_objects(canvas = "canvas", objects = []) {
    set_global("objects", field_name(canvas, false), objects);
}

/**
 * Get the list of objects associated with canvas
 * @param {string} canvas The name of the canvas
 * @returns {any}
 */
export function get_canvas_lines(canvas = "canvas") {
    return get_global("lines", field_name(canvas, false));
}

/**
 * Set the list of lines associated with canvas to lines
 * @param {string} canvas The name of the canvas
 * @param {any[]} lines The lines
 * @returns {any}
 */
export function set_canvas_lines(canvas = "canvas", lines = []) {
    set_global("lines", field_name(canvas, false), lines);
}

/**
 * Create an anonymous paper canvas
 * @param {string} name The name of the canvas
 * @returns {any}
 */
export function anon_two_canvas(name = "canvas") {
    two_paint(name, []);
}

/**
 * Set up 2D canvas for a question
 * @param {string} name The name is canvas_name
 * @param {object[]} obj The list of objects 
 * @param {string} type Type mouse or move 
 * @param {function} fun The mouse function 
 */
export function set_two_canvas(name = "1", obj = [], type = "", fun = x => x) {
    if (type == "mouse") {
        set_state("custom", "canvas_" + name);
        set_func("canvas_" + name + "_mouse", fun);
    }
    two_paint("canvas_" + name, obj);
}

export function set_three_canvas(name = "1", obj = []) {
    three_paint("canvas_" + name, obj);
}

/**
 * Create an anonymous three canvas
 * @param {string} name The name of the canvas
 * @returns {any}
 */
export function anon_three_canvas(name = "canvas") {
    three_paint(name, [], "none");
}

export function dispose_three_object(obj) {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
    if (obj) obj.dispose();
}

/**
 * Get canvas state
 * @param {string} name Canvas name
 * @param {string} def Default
 * @returns {string}
 */
export function get_state(name, def = "none") {
    let id = name + "_state";
    let state = get_str(id, "", true);
    if (state.trim() == "") {
        state = def;
        set_str(state, id);
    }
    return state;
}

/**
 * Set the camera to fixed position
 * @param {object} camera Camera object 
 * @param {object[]} objects List of objects
 * @param {object} orbit Orbit control
 */
export function set_camera(camera, objects = [], orbit) {
    let x0 = 0;
    let y0 = 0;
    let z0 = 2 * Math.SQRT2;
    let x1 = 0;
    let y1 = 0;
    let z1 = 0;
    let attach = {};
    let set = false;
    for (let o of objects) {
        if (starts_with(o.type, "cam")) {
            x0 = o.x0 || 0;
            y0 = o.y0 || 0;
            z0 = o.z0 || 0;
            x1 = o.x1 || 0;
            y1 = o.y1 || 0;
            z1 = o.z1 || 0;
            set = true;
        }
        else if (!set && starts_with(o.type, ["axis", "axes"])) {
            x0 = o.x1 * Math.SQRT2 || 0;
            y0 = o.y1 * Math.SQRT2 || 0;
            z0 = o.z1 * 2 || 0;
            x1 = 0;
            y1 = 0;
            z1 = 0;
            set = true;
        }
        else if (o.cam) attach = o;
        else if (o.ram && o.obj) {
            o.obj.visible = true;
            o.ram = false;
        }
    }
    if (attach.obj) {
        camera.position.set(0, 0, 0);
        camera.lookAt(0, 0, 1);
        attach.obj.visible = false;
        attach.obj.add(camera);
        attach.ram = true;
    }
    else {
        camera.removeFromParent();
        camera.position.set(y0, z0, x0);
        camera.lookAt(y1, z1, x1);
        if (orbit) orbit.target.set(y1, z1, x1);
    }
}

export function set_camera_page(canvas = "", name = "", slow = "100", fast = "10") {
    let obj = get_canvas_objects(canvas);
    let cam = get_global("camera", canvas);
    let orbit = get_global("orbit", canvas);
    if (cam && obj) {
        let follow = name == "" ? [] : get_object_by_value(obj, "name", get_str(name));
        let main = false;
        if (!follow.length || (follow.length && follow[0].cam)) main = true;
        if (main) {
            set_object_by_value(obj, "cam", true, "cam", false);
            orbit.enabled = true;
            set_str(fast, canvas + "_fr");
        }
        else {
            follow[0].cam = true;
            orbit.enabled = false;
            set_str(slow, canvas + "_fr");
        }
        set_camera(cam, obj, orbit);
    }
}

/**
 * Set the canvas scale
 * @param {object} context Context
 * @param {object[]} objects List of objects
 */
export function set_canvas_scale(context, objects = [], name = "") {
    let bounds;
    for (let o of objects) {
        if (starts_with(o.type, "camera")) {
            bounds = o;
            break;
        }
    }
    if (!bounds) {
        scale_to_canvas(objects, name);
        set_canvas_scale(context, objects, name);
    }
    else {
        let b0 = bounds.b0;
        let b1 = bounds.b1;
        //let m = bounds.m;
        let x0 = b0.max_x - b0.min_x;
        let x1 = b1.max_x - b1.min_x;
        let y0 = b0.max_y - b0.min_y;
        let y1 = b1.max_y - b1.min_y;
        console.log(x0, x1, y0, y1, objects);
        //context.translate(b0.min_x, b0.min_y);
        context.scale(x0 / x1, y0 / y1);
    }
}

/**
 * String encryption
 * @param {string} str The string
 * @param {number} key The key
 * @returns {any}
 */
export function gen_str(str = "", key = 13) {
    let list = str.split("");
    let char = list.map(c => c.charCodeAt(0));
    let num = char.map(c => c ^ key);
    let code = String.fromCharCode(...num);
    return code;
}

/**
 * Update label
 * @param {any} context -1 for 3D and context for 2D
 * @param {any} canvas Canvas 
 * @param {object[]} objects List of objects
 * @param {any} lines List of lines 
 * @param {any} p Mouse position 
 * @param {any} mouse_in Track of previous object
 * @param {string} page The page number
 * @returns 
 */
export function update_viz(context, canvas, objects, lines, p, mouse_in = "", page = "") {
    if (context == -1) {
        if (lines && lines.parent) {
            let label = lines.parent.getObjectByName("tlt");
            if (mouse_in) mouse_in.visible = false;
            if (label) {
                mouse_in = label;
                label.visible = true;
            }
        }
        return mouse_in;
    }
    else {
        let cur_in = "";
        for (let o of objects) {
            if (!o.hid && o.tlt && is_inside(p, o, o.in)) {
                draw_label(context, canvas, o.tlt, o.xc, o.yc, { dx: 0, dy: 20 });
                cur_in = o.id;
                break;
            }
        }
        if (cur_in != mouse_in) {
            quick_refresh(context, canvas, objects, lines);
            return cur_in;
        }
        return mouse_in;
    }
}

/**
 * Check if o is inside p
 * @param {any} p The point
 * @param {any} o The object
 * @param {string} type box or circle or line
 * @param {boolean} part whether only part needs to be contained
 * @param {number} tol Tolerance
 * @param {number} skip Points to skip
 * @returns {boolean}
 */
export function is_containing(p = [], o = { type: "none" }, type = "box", part = true, tol = get_size("close"), skip = get_size("skip")) {
    let dist = dist_between_bounding_box(p, o);
    if (dist > tol) return false;
    let ins = false;
    let check = [];
    let last = {};
    let center = [];
    if (is_vec(o)) {
        last = o[o.length - 1];
        if (starts_with(type, "cir")) {
            center = [0.5 * (last.min_x + last.max_x), 0.5 * (last.min_y + last.max_y)];
            check.push({ x: center[0], y: center[1] });
        }
        else if (starts_with(type, "line")) {
            for (let i = 0; i < p.length / 2; i++) {
                check.push(p[i]);
                check.push(p[p.length - 1 - i]);
            }
        }
        else {
            check.push({ x: last.min_x, y: last.min_y });
            check.push({ x: last.max_x, y: last.max_y });
            check.push({ x: last.max_x, y: last.min_y });
            check.push({ x: last.min_x, y: last.max_y });
        }
    }
    else {
        if (starts_with(type, "cir")) {
            center = [o.x, o.y];
            check.push({ x: center[0], y: center[1] });
        }
        else if (starts_with(type, "line")) {
            check.push({ x: o.x0, y: o.y0 });
            check.push({ x: o.x1, y: o.y1 });
        }
        else {
            check.push({ x: o.x0, y: o.y0 });
            check.push({ x: o.x1, y: o.y1 });
            check.push({ x: o.x0, y: o.y1 });
            check.push({ x: o.x1, y: o.y0 });
        }
    }
    for (let ci of check) {
        ins = inside_poly_line(ci, p, tol, skip);
        if (!ins && !part) return false;
        if (ins && part) return true;
    }
    if (starts_with(type, "cir")) {
        let radius = [];
        if (is_vec(o)) radius = [0.5 * (last.max_x - last.min_x), 0.5 * (last.max_y - last.min_y)];
        else radius = [o.dx, o.dy];
        for (let i = 0; i < p.length / 2; i += skip) {
            ins = is_within_radius(p[i], radius, center, tol);
            if (!ins && !part) return false;
            if (ins && part) return true;
            ins = is_within_radius(p[p.length - 1 - i], radius, center, tol);
            if (!ins && !part) return false;
            if (ins && part) return true;
        }
        return false;
    }
    else return false;
}

/**
 * Check if p is touching o
 * @param {any} p The point
 * @param {any} o The object
 * @param {string} type box or circle or line
 * @param {number} tol Tolerance
 * @param {number} skip Points to skip
 * @returns {boolean}
 */
export function is_touching(p = [], o = { type: "none" }, type = "box", tol = get_size("close"), skip = get_size("skip")) {
    let dist = dist_between_bounding_box(p, o);
    if (dist > tol) return false;
    else {
        for (let i = 0; i < p.length / 2; i += skip) {
            if (is_inside(p[i], o, type, tol)) return true;
            if (is_inside(p[p.length - 1 - i], o, type, tol)) return true;
        }
        return false;
    }
}

/**
 * Check if p is inside o
 * @param {any} p The point
 * @param {any} o The object
 * @param {string} type box or circle or line
 * @param {number} tol Tolerance
 * @param {number} skip Points to skip
 * @returns {boolean}
 */
export function is_inside(p = { x: 0, y: 0 }, o = { type: "none" }, type = "box", tol = get_size("close"), skip = get_size("skip")) {
    if (is_vec(o)) {
        let last = o[o.length - 1];
        let close = is_between(p.x, last.min_x, last.max_x, tol) && is_between(p.y, last.min_y, last.max_y, tol);
        if (!close) return false;
        else if (starts_with(type, "cir")) return inside_poly_line(p, o, tol, skip);
        else if (starts_with(type, "line")) return close_to_poly_line(p, o, tol, skip);
        else return close;
    }
    else if (starts_with(type, "cir")) return is_within_radius([p.x, p.y], [o.dx, o.dy], [o.xc, o.yc], tol);
    else if (starts_with(type, "line")) return dist_from_point_to_line([p.x, p.y], [o.x0, o.y0], [o.x1, o.y1], false, true) < tol;
    else if (starts_with(type, "start")) return is_within_radius([p.x, p.y], [0, 0], [o.x0, o.y0], tol);
    else if (starts_with(type, "end")) return is_within_radius([p.x, p.y], [0, 0], [o.x1, o.y1], tol);
    else return is_between(p.x, o.x0, o.x1, tol) && is_between(p.y, o.y0, o.y1, tol);
}

/**
 * Find the objects the point is inside.
 * @param {object} p The point
 * @param {object[]} obj The list of objects
 * @param {boolean} first Whether to return the first one
 * @param {string} type Box or circle or line 
 * @param {number} tol Tolerance
 */
export function find_obj_inside(p = { x: 0, y: 0 }, obj = [], first = true, type = "box", tol = get_size("close")) {
    let list = [];
    let d = -1;
    let td = -1;
    let od = null;
    for (let o of obj) {
        if (is_inside(p, o, type, tol)) {
            td = dist_sq([p.x, p.y], [o.xc, o.yc]);
            if (d < 0 || td < d) {
                d = td;
                od = o;
            }
            list.push(o);
        }
    }
    return first ? od : list;
}

/**
 * Distance between either polylines or objects
 * @param {any} o0 Object 1
 * @param {any} o1 Object 2 
 * @returns {number}
 */
export function dist_between_bounding_box(o0 = {}, o1 = {}) {
    let last = {};
    let c0 = [];
    let d0 = [];
    if (is_vec(o0)) {
        last = o0[o0.length - 1];
        c0 = [last.min_x, last.min_y];
        d0 = [last.max_x, last.max_y];
    }
    else {
        c0 = [Math.min(o0.x0, o0.x1), Math.min(o0.y0, o0.y1)];
        d0 = [Math.max(o0.x0, o0.x1), Math.max(o0.y0, o0.y1)];
    }
    let c1 = [];
    let d1 = [];
    if (is_vec(o1)) {
        last = o1[o1.length - 1];
        c1 = [last.min_x, last.min_y];
        d1 = [last.max_x, last.max_y];
    }
    else {
        c1 = [Math.min(o1.x0, o1.x1), Math.min(o1.y0, o1.y1)];
        d1 = [Math.max(o1.x0, o1.x1), Math.max(o1.y0, o1.y1)];
    }
    return dist_between_box(c0, d0, c1, d1, true);
}

/**
 * Find distance between two boxes
 * @param {number[]} c0 Corner of box 1
 * @param {number[]} d0 Corner of box 1
 * @param {number[]} c1 Corner of box 2
 * @param {number[]} d1 Corner of box 2
 * @param {boolean} fast Wheter c0, c1 are min and d0, d1 are max
 * @returns {number}
 */
export function dist_between_box(c0 = [0, 0], d0 = [0, 0], c1 = [0, 0], d1 = [0, 0], fast = false) {
    let min0 = c0;
    let max0 = d0;
    let min1 = c1;
    let max1 = d1;
    if (!fast) {
        min0 = ele_min(c0, d0);
        max0 = ele_max(c0, d0);
        min1 = ele_min(c1, d1);
        max1 = ele_max(c1, d1);
    }
    let u = ele_max(vec_add(min0, max1, 1, -1), 0);
    let v = ele_max(vec_add(min1, max0, 1, -1), 0);
    return Math.sqrt(norm_sq(u) + norm_sq(v));
}

/**
 * Check if a polyline is closed
 * @param {any} p The list of points
 * @param {number} r distance to be considered close
 */
export function is_closed(p = [], r = get_size("closure")) {
    let first = p[0];
    let last = p[p.length - 1];
    return dist_sq([first.x, first.y], [last.x, last.y]) <= r * r;
}

/**
 * Find if a point is close to a polyline (with lots of points)
 * @param {object} p The point 
 * @param {any} o The object
 * @param {number} tol Tolerance
 * @param {number} skip Number of points to skip
 * @returns {boolean}
 */
export function close_to_poly_line(p = { x: 0, y: 0 }, o = [], tol = get_size("close"), skip = get_size("skip")) {
    let ip = 0;
    for (let i = 0; i < o.length / 2; i += skip) {
        ip = Math.min(i + skip, o.length - 1);
        if (dist_from_point_to_line([p.x, p.y], [o[i].x, o[i].y], [o[ip].x, o[ip].y]) <= tol) return true;
        if (dist_from_point_to_line([p.x, p.y], [o[o.length - 1 - i].x, o[o.length - 1 - i].y], [o[o.length - 1 - ip].x, o[o.length - 1 - ip].y]) <= tol) return true;
    }
    return false;
}

/**
 * Find if a point is inside a polyline (with lots of points)
 * @param {object} p The point 
 * @param {any} o The object
 * @param {number} tol Tolerance
 * @param {number} skip Number of points to skip
 * @returns {boolean}
 */
export function inside_poly_line(p = { x: 0, y: 0 }, o = [], tol = get_size("close"), skip = get_size("skip")) {
    let ip = tol * 0;
    let c = 0;
    let n = o;
    if (skip > 1) {
        n = [];
        for (let i = 0; i < o.length; i += skip) n.push(o[i]);
    }
    for (let i = 0; i < n.length; i++) {
        ip = i == 0 ? n.length - 1 : i - 1;
        if ((n[i].y > p.x) != (n[ip].y > p.y) && ((p.x - n[i].x) * (n[ip].y - n[i].y) < (n[ip].x - n[i].x) * (p.y - n[i].y))) c++;
    }
    return c % 2 == 1;
}

/**
 * Clears all drawings on canvas
 * @param {string} layer The name of context
 * @param {string} name The name of the canvas
 * @param {string} all Either "none" or "part" or "all"
 * @returns {any}
 */
export function clean_drawing(layer = "node", name = "canvas", all = "part") {
    if (layer == "all" || layer == "node") {
        let objects = get_canvas_objects(name);
        if (all == "all") objects.length = 0;
        else if (all == "none") deselect_object(objects);
        else {
            let pg = get_str(name + "_page", "", true);
            for (let i = objects.length - 1; i >= 0; i--) {
                if (objects[i].bg == false && (pg == "" || pg == objects[i].pg)) objects.splice(i, 1);
            }
        }
    }
    if (layer == "all" || layer == "pen") {
        let lines = get_canvas_lines(name);
        if (all == "all") lines.length = 0;
        else {
            let pg = get_str(name + "_page", "", true);
            let end = 0;
            for (let i = lines.length - 1; i >= 0; i--) {
                end = lines[i].length - 1;
                if (pg == "" || pg == lines[i][end].pg) lines.splice(i, 1);
            }
        }
    }
    refresh_paint(name);
}

/**
 * Deselect paper objects
 * @param {object[]} list The list of objects
 * @returns {any}
 */
export function deselect_object(list = []) {
    for (let o of list) {
        if (o.sel) o.sel = false;
        if (o.type == "grid") o.mat = o.mat.map(mi => mi.map(mij => 0));
    }
}

/**
 * Clears all drawing from a layer
 * @param {string} layer The name of the layer
 * @param {string} name The name of the canvas
 * @param {string} all Either "part" or "all"
 * @returns {any}
 */
export function clean_paper(layer = "", name = "canvas", all = "part") {
    clean_drawing(layer, name, all);
}

/**
 * Clears all text or drawings of an element
 * @param {string|string[]} id The name of the element
 * @returns {any}
 */
export function clean(id = "canvas") {
    if (is_vec(id)) id.forEach(i => clean(i));
    else {
        let name = String(id);
        if (name.includes(";;")) name.split(";;").forEach(s => clean(s.trim()));
        let element = get_elem(name);
        let type = get_elem_type(element);
        if (starts_with(type, "input_text")) element.value = "";
        else if (starts_with(type, "input_radio")) element.checked = false;
        else if (starts_with(type, "span")) element.innerHTML = "";
        else if (starts_with(type, "canvas")) clean_drawing("all", name);
    }
}

/**
 * Redraws all lines and objects on canvas
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas object or layer
 * @param {any[]} objects The list of objects, each object has a type and other parameters
 * @param {any[]} lines The list of lines, each line has a list of points with x, y attributes
 * @returns {any}
 */
export function quick_refresh(ctx, cvs, objects = [], lines = []) {
    let ind = -1;
    for (let i = objects.length - 1; i >= 0; i--) {
        if (starts_with(objects[i].type, ["img", "back", "slide"]) && !objects[i].img) {
            ind = i;
            break;
        }
    }
    if (ind >= 0) {
        let ig = new Image();
        let img = objects[ind];
        ig.src = img.txt || "photo/image003.png";
        ig.onload = function () {
            img.txt = "";
            img.img = ig;
            quick_refresh(ctx, cvs, objects, lines);
        };
        ig.onerror = function () {
            img.txt = "";
            quick_refresh(ctx, cvs, objects, lines);
        };
    }
    else {
        if (cvs != -1) clear_canvas(ctx, cvs);
        objects.forEach(o => draw_object(ctx, cvs, o));
        if (cvs != -1) lines.forEach(l => draw_polyline(ctx, cvs, l));
    }
}

/**
 * Find if there is an image that needs to be loaded
 * @param {object[]} obj The list of objects
 * @returns {any}
 */
export function find_image(obj = []) {
    for (let o of obj) {
        if (o.type == "img" && !o.img) return o;
    }
    return false;
}

/**
 * Update all objects on canvas
 * @param {any} ctx The context of the canvas
 * @param {any} cvs The canvas object or layer
 * @param {any[]} objects The list of objects, each object has a type and other parameters
 * @returns {any}
 */
export function quick_update(ctx, cvs, objects = []) {
    objects.forEach(o => update_object(ctx, cvs, o));
    objects.forEach(o => draw_object(ctx, cvs, o));
}

/**
 * Clear the canvas
 * @param {any} ctx The context or 
 * @param {any} cvs The canvas
 * @returns {any}
 */
export function clear_canvas(ctx, cvs) {
    if (cvs == -1) {
        while (ctx.children.length > 0) ctx.remove(ctx.children[0]);
    }
    else {
        ctx.save();
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, cvs.width, cvs.height);
        ctx.restore();
    }
}

/**
 * Redraws all lines and objects on canvas
 * @param {string} names The name of the canvas
 * @param {object[]} add_obj Additional objects
 * @param {object[]} add_line Additional line
 * @param {boolean} clear Whether to remove original objects
 * @returns {any}
 */
export function refresh_paint(names = "canvas", add_obj = [], add_line = [], clear = false) {
    let name = field_name(names, false);
    let canvas = get_global("canvas", name);
    let context = get_global("context", name);
    let lines = get_canvas_lines(name);
    let objects = get_canvas_objects(name);
    if (clear && add_obj.length) objects.length = 0;
    if (clear && add_line.length) lines.length = 0;
    append_to(objects, add_obj);
    append_to(lines, add_line);
    if (clear) clear_canvas(context, canvas);
    quick_refresh(context, canvas, objects, lines);
}

/**
 * Append elements of one array to another
 * @param {any[]} a The target array
 * @param {any[]} b The source array
 * @returns {any[]}
 */
export function append_to(a, b) {
    let n = a.length;
    let m = b.length;
    a.length = n + m;
    for (let i = 0; i < m; i++) a[n + i] = b[i];
    return a;
}

/**
 * Set the page number on canvas
 * @param {string} canvas The name of the canvas
 * @param {string} incr Increase
 * @param {string} min First page
 * @param {string} max Last 
 * @param {string} page The field
 * @returns {any}
 */
export function set_canvas_page(canvas = "canvas", incr = "0", min = "1", max = "100", page = canvas + "_page") {
    let pg = get_str(page, "", true);
    let dp = get_num(incr);
    let obj = get_canvas_objects(canvas);
    let lns = get_canvas_lines(canvas);
    if (dp) {
        let mx = 100;
        if (max == "*") {
            mx = Math.max(...obj.map(oi => get_num(oi.pg, 0))) + 1;
        }
        else mx = get_num(max, 100);
        pg = String(clamp(get_num(pg) + dp, get_num(min, 1), mx));
    }
    fix_page_number(obj, lns, pg);
    set_str(pg, page);
    refresh_paint(canvas);
}

/**
 * Convert X##1-n.ext to [X1.ext, X2.txt, ...]
 * @param {string} slides List of slides
 * @returns {string[]}
 */
export function list_file_names(slides = "") {
    let hash = slides.lastIndexOf("##");
    let dot = slides.lastIndexOf(".");
    if (hash < 0) return [slides];
    if (dot <= hash) dot = slides.length;
    let num = slides.substring(hash + 2, dot);
    let dash = num.lastIndexOf("-");
    let from = 0;
    let too = 0;
    if (dash >= 0) {
        from = get_num(num.substring(0, dash), 0);
        too = get_num(num.substring(dash + 1), 0);
    }
    if (too > from) {
        let list = [];
        for (let i = from; i <= too; i++) list.push(slides.substring(0, hash) + i + slides.substring(dot));
        return list;
    }
    else return [slides.substring(0, hash) + slides.substring(dot)];
}

export function slides_nav_page(page = "0", nav = "0", div = "div") {
    let ind = 1;
    let cur = Math.max(get_num(page, 0) + get_num(nav, 0), 0);
    let elem = get_elem(div + ind);
    if (page.startsWith("@")) set_str(cur, page);
    while (elem) {
        if (cur == 0 || ind == cur) elem.hidden = false;
        else elem.hidden = true;
        ind++;
        elem = get_elem(div + ind);
    }
    if (cur >= ind) {
        elem = get_elem(div + (ind - 1));
        elem.hidden = false;
        if (page.startsWith("@")) set_str(ind - 1, page);
    }
}

/**
 * Set the background on canvas
 * @param {string} canvas The name of the canvas
 * @param {string} paper The paper type
 * @param {string} slide The slide link (or line number)
 * @returns {any}
 */
export function set_slides_page(canvas = "canvas", paper = canvas + "_paper", slide = canvas + "_slides") {
    let type = get_str(paper, "");
    let obj = get_canvas_objects(canvas);
    let cvs = get_global("canvas", field_name(canvas, false));
    remove_object_by_value(obj, "bg", true);
    if (type == "slides") {
        let slides = get_str(slide, "", true);
        if (slides.includes("##")) {
            let list = list_file_names(slides);
            for (let i = 0; i < list.length; i++) obj.unshift({ type: "img", bg: true, x0: 0, y0: 0, x1: cvs.width, y1: cvs.height, txt: list[i], pg: String(i + 1) });
        }
        else obj.unshift({ type: "img", bg: true, x0: 0, y0: 0, x1: cvs.width, y1: cvs.height, txt: slides, pg: "*" });
    }
    else if (type == "line" || type == "grid") {
        let n = get_num(slide, 10, true) || 10;
        let m = 1;
        if (type == "grid") m = Math.max(Math.floor(cvs.width / (cvs.height / n)), 1);
        obj.unshift({ type: "grid", bg: true, x0: 0, y0: 0, x1: cvs.width, y1: cvs.height, mat: rep(0, n, m), pg: "*" });
    }
    refresh_paint(canvas);
}

/**
 * Find the first vector in the list
 * @param {any[]} s List of things
 * @param {any} def Default
 * @returns {any[]}
 */
export function first_vec(s = [], def = []) {
    for (let si of s) {
        if (is_vec(si)) return si;
    }
    if (is_vec(def)) return def;
    else if (typeof def == "string") return [get_str(s, def)];
    else if (typeof def == "number") return [get_num(s, def)];
    else return [];
}

export function key_three_page(key = "", name = "", canvas = "canvas") {
    let objects = get_global("objects", canvas);
    for (let o of objects) {
        if ((name.endsWith("_") && starts_with(o.name, name)) || (name.startsWith("_") && ends_with(o.name, name)) || o.name == name) key_three(key, o);
    }
}

export function key_three(key = "", o = { type: "" }) {
    if (o.object) {
        let action = o["key_" + key.toLowerCase()];
        let factor = key == key.toLowerCase() ? 1 : 5;
        if (starts_with(action, ["stop"])) {
            o.idr = 1 - o.idr;
            o.idt = 1 - o.idt;
        }
        else if (starts_with(action, ["tpx", "mpx"])) o.object.position.x += o.dta * factor;
        else if (starts_with(action, ["tnx", "mnx"])) o.object.position.x -= o.dta * factor;
        else if (starts_with(action, ["tpy", "mpy"])) o.object.position.y += o.dta * factor;
        else if (starts_with(action, ["tny", "mny"])) o.object.position.y -= o.dta * factor;
        else if (starts_with(action, ["tpz", "mpz"])) o.object.position.z += o.dta * factor;
        else if (starts_with(action, ["tnz", "mnz"])) o.object.position.z -= o.dta * factor;
        else if (starts_with(action, ["rcc"])) o.object.rotateOnWorldAxis(vec_three([o.ry1 - o.ry0, o.rz1 - o.rz0, o.rx1 - o.rx0], true), o.dra * factor);
        else if (starts_with(action, ["rc", "rot"])) o.object.rotateOnWorldAxis(vec_three([o.ry1 - o.ry0, o.rz1 - o.rz0, o.rx1 - o.rx0], true), -o.dra * factor);
    }
}

/**
 * Get the three.js object
 * @param {string} name The name of the object  
 * @param {any} def The default value
 * @returns {any}
 */
export function get_three(name = "", def = false) {
    let obj = get_global("three", name, def);
    if (obj) return obj;
    else if (def) return def;
    else {
        let nd = def;
        if (name == "box") nd = new THREE.BoxGeometry(1, 1, 1);
        else if (name == "sphere") nd = new THREE.SphereGeometry(1, 32, 16);
        else if (name == "cone") nd = new THREE.ConeGeometry(1, 1, 32);
        else if (name == "cylinder") nd = new THREE.CylinderGeometry(1, 1, 1, 32);
        else if (name == "torus") nd = new THREE.TorusGeometry(1, 0.2, 16, 100);
        else if (name == "plane") nd = new THREE.PlaneGeometry(1, 1);
        else if (name == "circle") nd = new THREE.CircleGeometry(1, 32);
        else if (name == "icosahedron") nd = new THREE.IcosahedronGeometry(1, 0);
        else if (name == "octahedron") nd = new THREE.OctahedronGeometry(1, 0);
        else if (name == "dodecahedron") nd = new THREE.DodecahedronGeometry(1, 0);
        return get_global("three", name, nd);
    }
}

/**
 * Find mean and max letter width: costly, don't use.
 * @param {number} size The size
 * @param {string} font The font 
 */
export function average_width(size = 20, font = "Arial") {
    let letters = seq("!", "~");
    let max = 0;
    let mean = 0;
    for (let a of letters) {
        let cur = font_width(a, size, font) / size;
        max = Math.max(cur, max);
        mean += cur;
    }
    return [mean / letters.length, max];
}

/**
 * Get exact size
 * @param {string} text Text
 * @param {number} size PX font size
 * @param {string} font Font name
 * @param {any} canvas Canvas 
 * @returns {number}
 */
export function font_width(text = "", size = 20, font = "Arial", canvas = null) {
    let cvs = canvas ? canvas : document.createElement("canvas");
    let ctx = cvs.getContext("2d");
    if (ctx) {
        if (size > 0) ctx.font = size + "px " + font;
        return ctx.measureText(text).width;
    }
    if (!canvas) cvs.remove();
    return 0;
}

/**
 * Approximate the width of text
 * @param {string} text Text
 * @param {number} size Font size
 * @param {boolean} max Assumes max width
 */
export function approx_font_width(text = " ", size = 1, max = false) {
    let ratio = max ? 1.01513671875 : 0.5296033494015957;
    return Math.max(1, text.length) * size * ratio;
}

/**
 * Convert an array to THREE vector
 * @param {number|number[]} x 
 * @param {boolean} norm Whether to normalize
 * @returns {any}
 */
export function vec_three(x = [], norm = false) {
    if (is_vec(x)) {
        let n = x.length;
        let p;
        if (n == 3) p = new THREE.Vector3(x[0], x[1], x[2]);
        else if (n == 2) p = new THREE.Vector2(x[0], x[1]);
        else if (n == 4) p = new THREE.Vector4(x[0], x[1], x[2], x[3]);
        if (p) {
            if (norm) {
                let l = p.lengthSq();
                if (l != 0) return p.normalize();
            }
            return p;
        }
        else return vec_three([x[0], x[0], x[0]], norm);
    }
    else return vec_three([x, x, x], norm);
}

/**
 * Move x towards 0 by y.
 * @param {number} x The original number
 * @param {number} y The change
 * @param {number} zero The zero
 * @param {boolean} dir Whether to output the direction
 * @returns {number}
 */
export function move_to_zero(x = 0, y = 0, zero = 0, dir = false) {
    let z = 0;
    if (x > zero) z = Math.max(x - y, zero);
    else if (x < zero) z = Math.min(x + y, zero);
    else z = zero;
    return dir ? z - x : z;
}

/**
 * Update the object
 * @param {any} ctx The context
 * @param {any} cvs -1
 * @param {object} o The object
 */
export function update_object(ctx, cvs, o = { type: "" }) {
    if (ctx && cvs == -1 && o.obj) {
        if (o.rt1 || o.tx || o.ty || o.tz || o.sx || o.sy || o.sz) {
            if (o.rt1) {
                rotate_object(o, o.rt1, 0);
                o.obj.rotateOnWorldAxis(vec_three([o.ry, o.rz, o.rx], true), move_to_zero(o.rt1, o.dra, 0, true));
                o.rt1 = move_to_zero(o.rt1, o.dra, 0, false);
            }
            if (o.tx || o.ty || o.tz) {
                let len = norm([o.tx, o.ty, o.tz]);
                let dt = Math.min(len, o.dta);
                let dx = dt * o.tx / len || 0;
                let dy = dt * o.ty / len || 0;
                let dz = dt * o.tz / len || 0;
                translate_object(o, dx, dy, dz, 0);
                o.obj.position.x = o.y;
                o.obj.position.y = o.z;
                o.obj.position.z = o.x;
                o.tx = move_to_zero(o.tx, Math.abs(dx), 0, false);
                o.ty = move_to_zero(o.ty, Math.abs(dy), 0, false);
                o.tz = move_to_zero(o.tz, Math.abs(dz), 0, false);
            }
            if (o.sx || o.sy || o.sz) {
                let len = norm([o.sx, o.sy, o.sz]);
                let dt = Math.min(len, o.dsa);
                let dx = dt * o.sx / len || 0;
                let dy = dt * o.sy / len || 0;
                let dz = dt * o.sz / len || 0;
                scale_object(o, dx, dy, dz, 0);
                o.obj.scale.x += dy;
                o.obj.scale.y += dz;
                o.obj.scale.z += dx;
                o.sx = move_to_zero(o.sx, Math.abs(dx), 0, false);
                o.sy = move_to_zero(o.sy, Math.abs(dy), 0, false);
                o.sz = move_to_zero(o.sz, Math.abs(dz), 0, false);
            }
        }
        else {
            if (o.wr1.length) {
                o.rt1 = o.wr1.splice(0, 1);
            }
            if (o.wtx.length || o.wty.length || o.wtz.length) {
                o.tx = o.wtx.length ? o.wtx.splice(0, 1) : 0;
                o.ty = o.wty.length ? o.wty.splice(0, 1) : 0;
                o.tz = o.wtz.length ? o.wtz.splice(0, 1) : 0;
            }
            if (o.wsx.length || o.wsy.length || o.wsz.length) {
                o.sx = o.wsx.length ? o.wsx.splice(0, 1) : 0;
                o.sy = o.wsy.length ? o.wsy.splice(0, 1) : 0;
                o.sz = o.wsz.length ? o.wsz.splice(0, 1) : 0;
            }
        }
    }
}

export function get_material(texture, o) {
    let mat;
    if (o.metal) {
        if (texture.map) mat = new THREE.MeshStandardMaterial(texture);
        else mat = get_three("standard-" + texture.color) || get_three("standard-" + texture.color, new THREE.MeshStandardMaterial(texture));
        mat.metalness = o.metal || 0;
        mat.shininess = o.shiny || 0;
        mat.roughness = o.rough || 0;
    }
    else if (o.shiny) {
        if (texture.map) mat = new THREE.MeshStandardMaterial(texture);
        else mat = get_three("phong-" + texture.color) || get_three("phong-" + texture.color, new THREE.MeshPhongMaterial(texture));
        mat.shininess = o.shiny || 0;
    }
    else {
        if (texture.map) mat = new THREE.MeshStandardMaterial(texture);
        else mat = get_three("basic-" + texture.color) || get_three("basic-" + texture.color, new THREE.MeshBasicMaterial(texture));
    }
    return mat;
}

// TODO Put this as a part of create_material
export function create_circle_text_texture(text = "", color = "black", back = "white", ang0 = 0, ang1 = 2 * Math.PI, size = 256, border = 5) {
    let canvas = document.createElement("canvas");
    canvas.height = size;
    canvas.width = size;
    let context = canvas.getContext("2d");
    if (context) {
        context.fillStyle = color;
        context.fillRect(0, 0, size, size);
        context.fillStyle = back;
        context.beginPath();
        context.arc(size / 2, size / 2, size / 2 - border, Math.PI / 2 - ang0, Math.PI / 2 - ang1);
        context.fill();
        context.fillStyle = color;
        context.font = (size - 8 * border) / 3 + "px Arial";
        context.textAlign = "center";
        context.textBaseline = "bottom";
        context.translate(size / 2, size / 2);
        context.rotate(Math.PI / 2 - (ang0 + ang1) / 2);
        context.translate(0, -size / 6);
        context.fillText(text, 0, 0, size);
    }
    let texture = new THREE.CanvasTexture(canvas);
    canvas.remove();
    return texture;
}

export function create_text_texture(text = "", color = "black", back = "white", height = 256, width = height, border = 5) {
    let canvas = document.createElement("canvas");
    canvas.height = height;
    canvas.width = width;
    let context = canvas.getContext("2d");
    if (context) {
        context.fillStyle = color;
        context.fillRect(0, 0, width, height);
        context.fillStyle = back;
        context.fillRect(border, border, width - 2 * border, height - 2 * border);
        context.fillStyle = color;
        context.font = (height - 8 * border) + "px Arial";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(text, width / 2, height / 2, width);
    }
    let texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

export function hermite_at(u = 0.5, p0 = [0, 0], p1 = [1, 1], p0p = [1, 1], p1p = [1, 1]) {
    let u2 = u * u;
    let u3 = u2 * u;
    return p0.map((_, i) => (1 - 3 * u2 + 2 * u3) * p0[i] + (u - 2 * u2 + u3) * p0p[i] + (3 * u2 - 2 * u3) * p1[i] + (-u2 + u3) * p1p[i]);
}
//#endregion

//#region Color
/**
 * Get color from class
 * @param {number|number[]} y The class
 * @param {string[]} wheel The list of colors one for each class
 * @param {string} def The default color
 * @returns {string}
 */
export function get_color_from_class(y = 0, wheel = [], def = "") {
    if (is_vec(y)) {
        let c_class = arg_max(y);
        let color = str_to_hsl(wheel[c_class]);
        color[1] = Math.floor(y[c_class] * 100);
        return hsl_to_str(color);
    } else {
        let c_class = get_num(y, 0);
        let m = wheel.length;
        if (m > 0 && Number.isInteger(c_class)) return wheel[c_class];
        else if (m > 0) return class_to_color(c_class, wheel);
        else return def;
    }
}

/**
 * Generate sequence of color
 * @param {string} c0 Start
 * @param {string} c1 End
 * @param {number} n Number of colors 
 * @param {number} start Start sequence from start/n 
 * @returns 
 */
export function color_seq(c0 = "white", c1 = "black", n = 2, start = 0) {
    let sq = seq(start / n, 1, 0, n);
    return sq.map(i => get_color_from_class(i, [c0, c1], c1));
}

/**
 * Convert vector to color
 * @param {number[]} x Vector
 * @param {number} max Number of classes or -1
 * @param {boolean} fast Whether to assume x is integer 
 * @returns {string[]}
 */
export function vec_to_color(x = [0], max = -1, fast = false) {
    let t = max <= 0 ? n_cat(x) : max;
    if (fast) {
        let c = color_wheel(t);
        return x.map(i => c[i]);
    }
    else return x.map(i => class_to_color(i, t));
}

/**
 * Convert rbg to hsl
 * @param {number[]} x The rgb values
 * @param {boolean} frac Whether the values are from 0 to 1
 * @returns {number[]}
 */
export function rgb_to_hsl(x = [], frac = false) {
    let r = x[0] / (frac ? 1 : 255);
    let g = x[1] / (frac ? 1 : 255);
    let b = x[2] / (frac ? 1 : 255);
    let max = Math.max(r, g, b);
    let min = Math.min(r, g, b);
    let sum = max + min;
    let diff = max - min;
    let l = (max + min) * 0.5;
    let s = 0;
    let h = 0;
    if (max != min) {
        if (l < 0.5) s = diff / sum;
        else s = diff / (2.0 - sum);
        if (r == max) h = (g - b) / diff;
        else if (g == max) h = 2.0 + (b - r) / diff;
        else h = 4.0 + (r - g) / diff;
    }
    if (h < 0) h += 6;
    return [h * 60, s * 100, l * 100];
}

export function html_color_list(white = true) {
    if (white) return ["black", "red", "green", "blue", "white", "gray", "pink", "orange", "yellow", "pruple", "brown"];
    else return ["black", "red", "green", "blue", "gray", "pink", "orange", "yellow", "pruple", "brown"];
}

/**
 * Convert string to rgb vector
 * @param {string|string[]|string[][]} name Color name
 * @returns {number[]}
 */
export function str_to_rgb(name = "black") {
    if (is_vec(name)) return name.map(n => str_to_rgb(n));
    let fakeDiv = document.createElement("div");
    fakeDiv.style.color = name;
    document.body.appendChild(fakeDiv);
    let cs = window.getComputedStyle(fakeDiv);
    let pv = cs.getPropertyValue("color");
    document.body.removeChild(fakeDiv);
    let rgb = pv.substring(4).split(")")[0].split(",");
    return [Number(rgb[0]), Number(rgb[1]), Number(rgb[2])];
}

/**
 * Convert string to hsl vector
 * @param {string|string[]|string[][]} name Color name
 * @returns {number[]}
 */
export function str_to_hsl(name = "black") {
    return rgb_to_hsl(str_to_rgb(name));
}

/**
 * Convert rgb to string
 * @param {number[]} color RGB values
 * @returns {string}
 */
export function rgb_to_str(color = [0, 0, 0]) {
    let round = color.map(c => Math.round(c));
    if (color.length < 4) return join(round, ", ", "rgb(", ")");
    else {
        round[3] = color[3];
        return join(round, ", ", "rgba(", ")");
    }
}

/**
 * Convert hsl to string
 * @param {number[]} color HSL values
 * @returns {string}
 */
export function hsl_to_str(color = [0, 0, 0]) {
    let str = color[0] + ", " + Math.round(color[1]) + "%, " + Math.round(color[2]) + "%";
    if (color.length < 4 || color[3] == 1) return "hsl(" + str + ")";
    else return "hsla(" + str + ", " + color[3] + ")";
}

/**
 * Convert 0 to n a HSLA color
 * @param {number} x Value from 0 to 1
 * @param {number|string[]} n Number of classes or wheel
 * @param {number} sat Saturation (0 to 100)
 * @param {number} light Lightness (0 to 100)
 * @param {number} alpha Alpha (0 to 1)
 * @returns {any}
 */
export function class_to_color(x = 0, n = 3, sat = 100, light = 50, alpha = 1) {
    if (typeof n == "number") return hsl_to_str([x * Math.floor(360 / n), sat, light, alpha]);
    else {
        let i = Math.floor(x);
        let f = x - i;
        let c0 = str_to_hsl(get_i(n, i, "", true));
        let c1 = str_to_hsl(get_i(n, i + 1, "", true));
        return hsl_to_str(lerp(c0, c1, f));
    }
}

/**
 * Generate a list of equally spaced colors
 * @param {number} n The number of colors
 * @param {number} sat The saturation 0 to 100
 * @param {number} light The lightness 0 to 100
 * @param {number} alpha The alpha 0 to 1
 * @returns {any}
 */
export function color_wheel(n = 3, sat = 100, light = 50, alpha = 1) {
    return Array.from({ length: n }, (_, i) => class_to_color(i, n, sat, light, alpha));
}

/**
 * Compute the luminance given RGB
 * @param {number[]} rgb The RGB values
 * @returns {number}
 */
export function luminance(rgb = []) {
    let rs = rgb[0] / 255;
    let gs = rgb[1] / 255;
    let bs = rgb[2] / 255;
    let rr = (rs <= 0.03928 ? rs / 12.92 : Math.pow((rs + 0.055) / 1.055, 2.4));
    let gg = (gs <= 0.03928 ? gs / 12.92 : Math.pow((gs + 0.055) / 1.055, 2.4));
    let bb = (bs <= 0.03928 ? bs / 12.92 : Math.pow((bs + 0.055) / 1.055, 2.4));
    return 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
}

/**
 * Find the opposite color
 * @param {number[]} rgb The RGB values
 * @param {boolean} bw Whether to return black and white 
 * @returns {string}
 */
export function reverse_color(rgb = [], bw = true) {
    if (bw) {
        let lm = luminance(rgb);
        let wt = luminance([255, 255, 255]);
        let bk = luminance([0, 0, 0]);
        let crw = (wt + 0.05) / (lm + 0.05);
        let crb = (lm + 0.05) / (bk + 0.05);
        if (crw > crb) return "white";
        else return "black";
    }
    else return rgb_to_str([255 - rgb[0], 255 - rgb[1], 255 - rgb[2]]);
}
//#endregion

//#region Machine Learning
export function classify_threshold(y = [0], t = 0) {
    let c0 = y.reduce((s, yi, i) => s + (((i <= t && yi == 0) || (i > t && yi == 1)) ? 1 : 0), 0);
    let c1 = y.reduce((s, yi, i) => s + (((i <= t && yi == 1) || (i > t && yi == 0)) ? 1 : 0), 0);
    return Math.max(c0, y.length - c0, c1, y.length - c1);
}

export function bayes_net_joint(graph = [[0]], cpt = [[[0]]], x = [0]) {
    let prob = 1;
    let n = graph.length;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (graph[i][j] != 0) {
                prob *= x[0];
            }
        }
    }
}


export function cpt_to_list(graph = [[0]], cpt = [[[0]]], name = []) {
    let n = graph.length;
    let v;
    if (name.length == n) v = name;
    else v = str_seq(0, n, 1);
    let list = [];
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (graph[i][j] != 0) {
                list.push({ name: "p" + name[i] + name[j], prob: cpt[i][j][0] });
                list.push({ name: "p" + name[i] + "n" + name[j], prob: cpt[i][j][1] });
            }
        }
    }
}

/**
 * K-Means Clustering
 * @param {number[][]} x The data matrix
 * @param {number} nc The number of clusters
 * @param {object} param Parameters
 * @returns {any}
 */
export function train_k_means(x = [[0]], nc = 3, param = { l: 2, initial: [], max_iter: 100 }) {
    let m = x[0].length;
    let min = col_min(x);
    let max = col_max(x);
    let c = [];
    if (param.initial && param.initial.length == nc) c = param.initial;
    else {
        for (let i = 0; i < nc; i++) c.push(rand(min[i], max[i], m));
    }
    let pc = [];
    let y = [];
    let n_iter = 0;
    while (n_iter < (param.max_iter || 100) && (n_iter < 1 || sum_norm(c, pc) > 0.001)) {
        pc = clone(c);
        y = classify_k_means(x, c, { l: param.l || 2 });
        center_k_means(x, y, c);
        n_iter++;
    }
    return { center: c, cluster: y };
}

export function distortion(x = [[0]], y = [0], c = [[0]], param = { l: 2 }) {
    let d = get_num(param.l, Math.min(2, x[0].length));
    return y.reduce((s, yi, i) => s + dist_sq(x[i], c[yi], d), 0);
}

export function center_k_means(x = [[0]], y = [0], c = [[0]]) {
    let nc = c.length;
    let ct = rep(0, nc, c[0].length);
    let cn = rep(0, nc);
    let n = x.length;
    for (let i = 0; i < n; i++) {
        ct[y[i]] = vec_add(ct[y[i]], x[i]);
        cn[y[i]]++;
    }
    for (let i = 0; i < nc; i++) {
        if (cn[i] > 0) c[i] = vec_mul(ct[i], 1 / cn[i]);
    }
    return c;
}

export function classify_k_means(x = [[0]], c = [[0]], param = { l: 2 }) {
    return x.map(xi => classify_one_k_means_classify(xi, c, { l: get_num(param.l, 2) }));
}

export function classify_one_k_means_classify(x = [0], c = [[0]], param = { l: 2 }) {
    let d = c.map(cj => dist(x, cj, get_num(param.l, 2)));
    return arg_min(d);
}

/**
 * Construct the hierarchical cluster tree
 * @param {number[][]} x The data matrix
 * @param {number} nc The number of clusters
 * @returns {any}
 */
export function train_h_cluster(x = [[0]], nc = 1, param = { l: 2, method: "single" }) {
    let distance = pair_dist(x, param.l || 2);
    let n = distance.length;
    let cluster = seq(0, n - 1, 1);
    let tree = seq(0, n - 1, 1);
    let graph = rep(0, 2 * n - nc, 2 * n - nc);
    for (let i = 0; i < n - nc; i++) h_cluster_step(distance, cluster, param.method || "single", i, graph, tree);
    cluster = map_to_rank(cluster, true, true);
    return { cluster: cluster, graph: graph, tree: tree };
}

/**
 * One step of hierarchical clustering
 * @param {number[][]} distance The distance matrix
 * @param {number[]} cluster The current clusters
 * @param {string} method One of single, complete
 * @param {number} iter Cluster number
 * @param {number[][]} graph Current dendrogram
 * @returns {any}
 */
export function h_cluster_step(distance = [[0]], cluster = [0], method = "single", iter = 0, graph = [[0]], tree = [0]) {
    let ind = h_cluster_min(distance);
    let i = ind[0];
    let j = ind[1];
    let n = distance.length;
    let combine = method == "single" ? (x, y) => Math.min(x, y) : (x, y) => Math.max(x, y);
    for (let k = 0; k < n; k++) {
        distance[i][k] = k == i ? 0 : (k == j ? -1 : combine(distance[i][k], distance[j][k]));
        distance[k][i] = distance[i][k];
        distance[j][k] = -1;
        distance[k][j] = -1;
        if (cluster[k] == j) cluster[k] = i;
    }
    if (graph.length >= n + iter) {
        graph[n + iter][find_root(graph, i)] = 1;
        graph[n + iter][find_root(graph, j)] = 1;
    }
    if (tree.length == n) tree[j] = i;
}



/**
 * Find the cluster with minimum distance
 * @param {number[][]} d Distance matrix
 * @returns {any}
 */
export function h_cluster_min(d = [[0]]) {
    let n = d.length;
    if (n < 2) return [0, 0];
    let min = Number.POSITIVE_INFINITY;
    let ind = [0, 0];
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (d[i][j] < min && d[i][j] >= 0) {
                min = d[i][j];
                ind = [i, j];
            }
        }
    }
    return ind;
}

export function n_gram(list = [], n = 2, m = -1) {
    let size = m;
    if (m <= 0) size = Math.max(...list);
    if (n == 1) return hist_int(list, size);
    else {
        let shift = list.shift().push(list[0]);
        return hist_int(list, size, shift, size);
    }
}

export function empty_plot(model = {}) {
    return [];
}

export function d_tree_plot(model = {}) {
    let elem = d_tree_to_tree(model.tree);
    return mat_to_tree(elem.mat, 0, elem.nodes, elem.edges);
}

/**
 * Return xor labels
 * @param {number[][]} x The x values
 * @param {number[][]} w The weights
 * @param {number} p The probability of incorrect label
 * @returns {number[]}
 */
export function xor_label(x = [[0]], w = [[0]], p = 0) {
    let n = x.length;
    let y = rep(0, n);
    for (let wi of w) {
        for (let i in x) y[i] = (y[i] + ((vec_dot(x[i], wi, 1) > 0) ? 1 : 0)) % 2;
    }
    y = rand_flip(y, p);
    return y;
}

/**
 * Return seq labels
 * @param {number[][]} x The x values
 * @param {number[][]} w The weights
 * @param {number} p The probability of incorrect label
 * @returns {number[]}
 */
export function seq_label(x = [[0]], w = [[0]], p = 0) {
    let n = x.length;
    let y = rep(0, n);
    for (let i in x) y[i] = ((vec_dot(x[i], w[0], 1) > 0) ? 0 : 1);
    if (w.length > 2) {
        for (let i in x) {
            if (y[i] == 0) y[i] = ((vec_dot(x[i], w[1], 1) > 0) ? 0 : 1);
            else y[i] = ((vec_dot(x[i], w[2], 1) > 0) ? 1 : 0);
        }
    }
    y = rand_flip(y, p);
    return y;
}

/**
 * Randomly flip entries in y
 * @param {number[]} y The binary vector
 * @param {number} p Probability of flip
 * @returns {number[]}
 */
export function rand_flip(y = [], p = 0) {
    if (is_between(p, 0, 1)) {
        for (let i in y) {
            if (rand() < p) y[i] = 1 - y[i];
        }
    }
    return y;
}

/**
 * Get the data with name
 * @param {string} name name of the variable
 * @returns {any}
 */
export function get_data(name = "x") {
    return get_global("data", name);
}

/**
 * Set the data with name to x
 * @param {string} name The name of the variable
 * @param {number[]} x The variable array
 * @returns {any}
 */
export function set_data(name = "x", x = []) {
    set_global("data", name, x);
}


export function prob_classify_svm(x = [0], w = [0]) {
    return vec_dot(x, w, 1) > 0 ? [0, 1] : [1, 0];
}

export function classify_svm(x = [0], w = [0]) {
    return vec_dot(x, w, 1) > 0 ? 1 : 0;
}

export function activate_naive_bayes(x = [0], w = { prior: [], likelihood: [[]] }) {
    return w.prior.map((pi, i) => Math.log(pi) + w.likelihood[i].reduce((s, lj, j) => s + get_i(x, j, 0) * (lj <= 0 ? 0 : Math.log(lj)), 0));
}

export function prob_classify_naive_bayes(x = [0], w = { prior: [], likelihood: [] }) {
    let posterior = activate_naive_bayes(x, w);
    return normalize_sum(posterior.map(Math.exp), 1);
}

export function classify_naive_bayes(x = [0], w = { prior: [], likelihood: [] }) {
    return arg_max(activate_naive_bayes(x, w));
}

export function train_naive_bayes(x = [[0]], y = [0], param = {}) {
    let n = x.length;
    if (n == 0) return ({ w: [] });
    let yc = hist_int(y);
    let m = x[0].length;
    let k = yc.length;
    let prior = normalize_sum(yc, 1, param.smooth);
    let likelihood = rep(0, k, m);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) likelihood[y[i]][j] += x[i][j];
    }
    likelihood = normalize_sum_by_row(likelihood, 1, param.smooth);
    return ({ prior: prior, likelihood: likelihood });
}

export function activate_bayes_net(x = [0], y = 0, w = { w: [], g: [] }) {
    if (y == -1) {
        let m = x.length;
        let prod = 1;
        let e, p;
        for (let i = 0; i < m; i++) {
            if (x[i] >= 0) {
                e = 0;
                p = 0;
                for (let j = m - 1; j >= 0; j--) {
                    if (w.g[j][i]) {
                        e += x[j] * Math.pow(2, p);
                        p++;
                    }
                }
                prod *= w.w[i][e][x[i]];
            }
            else {
                let cx = x.map(xi => xi);
                let sum = 0;
                for (let v = 0; v < 2; v++) {
                    cx[i] = v;
                    sum += activate_bayes_net(cx, y, w);
                }
                return sum;
            }
        }
        return prod;
    }
    else {
        let vs = rep(0, 2);
        let cx = x.map(xi => xi);
        for (let v = 0; v < 2; v++) {
            cx[y] = v;
            vs[v] = activate_bayes_net(cx, -1, w);
        }
        return vs[x[y]] / vec_sum(vs);
    }
}

/**
 * Classification using a decision tree
 * @param {number[]} x The item
 * @param {object} w The tree
 * @returns {any}
 */
export function classify_d_tree(x = [0], tree = {}) {
    return activate_stump(x, tree);
}

export function prob_classify_d_tree(x = [0], tree = {}) {
    return one_hot(classify_d_tree(x, tree));
}

export function activate_stump(x = [0], tree = {}) {
    if (tree.left || tree.right) {
        let compare = str_to_fun(tree.compare || "<=");
        if (tree.variable < x.length && compare(x[tree.variable], tree.threshold)) return activate_stump(x, tree.left);
        else if (tree.variable < x.length) return activate_stump(x, tree.right);
    }
    else if (tree.children) {
        if (tree.variable < x.length && tree.children.length > x[tree.variable]) return activate_stump(x, tree.children[x[tree.variable]]);
    }
    return tree.label || 0;
}

/**
 * Create empty matrix
 * @param {number} n Number of rows
 * @returns {number[][]}
 */
export function empty_mat(n = 5) {
    let list = [];
    for (let i = 0; i < n; i++) list.push([]);
    return list;
}

export function train_d_tree(x = [[0]], y = [0], param = {}) {
    let n = x.length;
    if (n == 0) return ({ tree: { label: param.def || 0 } });
    let m = x[0].length;
    let ig = rep(0, m);
    let threshold = rep(-1, m);
    let sub_ig = rep(0, n);
    let arg = 0;
    if (param.max_depth) param.max_depth = param.max_depth - 1;
    else param.max_depth = x.length;
    if (param.max_depth == 1) return ({ tree: { label: mode(y, false, [param.def || 0]) } });
    let compare = str_to_fun(param.compare || "<=");
    param.compare = compare;
    for (let i = 0; i < m; i++) {
        if ((param.cat || []).includes(i)) ig[i] = info_gain(y, x, i, param.ratio);
        else {
            for (let j = 0; j < n; j++) sub_ig[j] = info_gain_bin(y, x, x[j][i], param.compare, i, param.ratio);
            arg = arg_max(sub_ig);
            threshold[i] = x[arg][i];
            ig[i] = sub_ig[arg];
        }
    }
    let split = arg_max(ig);
    if (ig[split] <= 0) return ({ tree: { label: mode(y, false, [param.def || 0]) } });
    else if ((param.cat || []).includes(split)) {
        let children = [];
        let xs = [];
        let ys = [];
        let xj = get_col(x, split);
        let k = Math.max(...xj);
        let ind = empty_mat(k);
        let sub_tree;
        for (let i = 0; i < n; i++) ind[xj[i]].push(i);
        for (let i = 0; i < k; i++) {
            xs = get_row(x, ind[i]);
            ys = get_row(y, ind[i]);
            sub_tree = train_d_tree(xs, ys, param);
            children.push(sub_tree.tree);
        }
        return ({ tree: { variable: split, children: children, compare: compare } });
    }
    else {
        let ind = empty_mat(2);
        let xj = get_col(x, split);
        for (let i = 0; i < n; i++) {
            if (compare(xj[i], threshold[split])) ind[0].push(i);
            else ind[1].push(i);
        }
        let left = train_d_tree(get_row(x, ind[0]), get_row(y, ind[0]), param);
        let right = train_d_tree(get_row(x, ind[1]), get_row(y, ind[1]), param);
        return ({ tree: { variable: split, threshold: threshold[split], left: left.tree, right: right.tree, compare: compare } });
    }
}

export function soft_max_likelihood(x = [0], y = 0, w = [[0]]) {
    return activate_soft_max(x, w)[y];
}

export function linear_max_likelihood(x = [0], y = 0, w = [[0]]) {
    return activate_linear_max(x, w)[y];
}

export function train_soft_max(x = [[0]], y = [0], param = { w0: [0] }) {
    return bf_gs_mle(x, y, param.w0, soft_max_likelihood, param);
}

export function train_linear_max(x = [[0]], y = [0], param = { w0: [0] }) {
    return bf_gs_mle(x, y, param.w0, linear_max_likelihood, param);
}

export function prob_classify_soft_max(x = [0], w = { w: [[0]] }) {
    return activate_soft_max(x, w.w);
}

export function prob_classify_linear_max(x = [0], w = { w: [[0]] }) {
    return activate_linear_max(x, w.w);
}

export function train_lagrange(x = [[0]], y = [0], param = {}) {
    if (is_mat(x)) train_lagrange(get_col(x, 0), y, param);
    else {
        if (param.cof) return ({ w: lagrange_polynomial(x, y) });
        else return ({ x: x, y: y });
    }
}

export function classify_lagrange(x = [0], w = {}) {
    let x0 = get_i(x, 0, 0);
    if (w.w) return w.w.reduce((s, wi, i) => s + wi * Math.pow(x0, i));
    else return w.y.reduce((s, yi, i) => s + yi * w.x.reduce((t, xm, m) => t * ((m == i || w.x[i] == xm) ? 1 : (x0 - xm) / (w.x[i] - xm)), 1), 0);
}

export function lagrange_polynomial(x = [0], y = [0]) {
    let n = Math.min(x.length, y.length) - 1;
    let ind = seq(0, n, 1);
    let den = ind.map(i => x.map(xi => Math.pow(xi, n - i)));
    let num = [y, ...den];
    let c = rep(0, n);
    let d = det(den);
    for (let i = 0; i <= n; i++) {
        let ri = num.splice(n - i + 1, 1)[0];
        c[i] = Math.pow(-1, n - i) * det(num) / d;
        num.splice(n - i + 1, 0, ri);
    }
    return c;
}

export function activate_soft_max(x = [0], w = [[0]]) {
    return soft_max(mat_dot_vec_row(w, x, 1));
}

export function activate_linear_max(x = [0], w = [[0]]) {
    return linear_max(mat_dot_vec_row(w, x, 1));
}

export function batch_gradient_soft_max(x = [[0]], y = [0], w = [[0]]) {
    return mat_mul(x.reduce((s, xi, i) => mat_add(s, gradient_soft_max(xi, y[i], w)), rep(0, w.length, w[0].length)), 1.0 / x.length);
}

export function gradient_soft_max(x = [0], y = 0, w = [[0]]) {
    let output = activate_soft_max(x, w);
    let db = vec_add(output, one_hot(y, w.length), 1, -1);
    let dw = out_dot(db, x);
    let gr = col_bind(dw, db);
    gr[0] = rep(0, gr[0].length);
    return gr;
}

export function ltu(z) {
    return z >= 0 ? 1 : 0;
}

export function loss_one(x = [0], y = 0, w = [[0]], activation = activate_soft_max, loss = loss_soft_max) {
    return loss(activation(x, w), y);
}

export function loss_all(x = [[0]], y = [0], w = [[0]], activation = activate_soft_max, loss = loss_soft_max) {
    return x.reduce((s, xi, i) => s + loss_one(xi, y[i], w, activation, loss), 0) / x.length;
}

export function loss_soft_max(output = [0], y = 0) {
    return -vec_dot(output.map(Math.log), one_hot(y, output.length));
}

/**
 * One hot encoding
 * @param {number|number[]} y Original 
 * @param {number} n Total 
 * @returns 
 */
export function one_hot(y = 0, n = 1) {
    let out = Array(n).fill(0);
    if (is_vec(y)) {
        for (let yi of y) {
            if (yi >= 0 && yi < n) out[Math.floor(yi)]++;
        }
        return out;
    }
    else if (y >= 0 && y < n) out[Math.floor(y)] = 1;
    return out;
}

export function log_it_grad(x = 0, g = 0) {
    return g * (1 - g);
}

export function update_logistic(x = [[0]], y = [0], w = { w: [0] }, i = 0, param = { alpha: 1 }) {
    let ai = activate_logistic(x[i], w);
    let db = - param.alpha * (ai - y[i]) * ai * (1 - ai);
    let nw = [];
    if (w.scale) nw = vec_add(w.w, scale_vec(x[i], w.scale, [0, 1]), 1, db);
    else nw = vec_add(w.w, x[i], 1, db);
    nw[nw.length - 1] += db;
    return { w: nw, scale: w.scale };
}

export function update_logistic_batch(x = [[0]], y = [0], w = { w: [0] }, param = { alpha: 1 }) {
    let dw = rep(0, w.w.length);
    for (let i in x) {
        let ai = activate_logistic(x[i], w);
        let db = (ai - y[i]) * ai * (1 - ai);
        if (w.scale) dw = vec_add(dw, scale_vec(x[i], w.scale, [0, 1]), 1, db);
        else dw = vec_add(dw, x[i], 1, db);
        dw[dw.length - 1] += db;
    }
    return { w: vec_add(w.w, dw, 1, -param.alpha), scale: w.scale };
}

export function update_nn(x = [0], c = 0, w = [[[0]]], alpha = 0.1, activation = log_it, gradient = log_it_grad) {
    let k = w[w.length - 1][0].length;
    let t = k == 1 ? [c] : one_hot(c, k);
    let a = activate_all_nn(x, { w: w }, activation);
    let y = a[a.length - 1];
    let dk = vec_add(y, t, 1, -1);
    //let dw = [];
    let nw = [];
    for (let i = w.length - 1; i >= 0; i--) {
        for (let j = dk.length - 1; j >= 0; j--) {
            dk[j] *= gradient(0, a[i + 1][j]);
        }
        let ctw = mat_mul(out_dot([...a[i], 1], dk), alpha);
        //dw.unshift(ctw);
        nw.unshift(mat_add(w[i], ctw, 1, -1));
        dk = mat_dot_vec_row(w[i], dk, 0);
    }
    return nw;
}

export function activate_all_nn(x = [0], w = { w: [[[0]]] }, activation = log_it) {
    let units = [x];
    w.w.forEach((wi, i) => units.push(activate_layer(units[i], wi, activation)));
    return units;
}

export function activate_logistic(x = [0], w = { w: [0] }) {
    if (w.scale) return log_it(vec_dot(scale_vec(x, w.scale, [0, 1]), w.w, 1));
    else return log_it(vec_dot(x, w.w, 1));
}

/**
 * Activate a neural network layer
 * @param {number[]} x The vector
 * @param {number[][]} w The weights (object or matrix)
 * @param {function} activation The activation function
 * @returns {any}
 */
export function activate_layer(x = [0], w = [[0]], activation = log_it) {
    let z = mat_dot_vec_col(w, x, 1);
    return activation(z);
}

/**
 * Convert string to activation function
 * @param {string} str The string
 * @param {boolean} tf Whether to return true/false for logistic and relu
 * @returns {any}
 */
export function str_to_act(str = "log", tf = false) {
    let txt = str.trim().toLowerCase();
    if (starts_with(txt, ["log", "sig"])) return tf ? "sigmoid" : log_it;
    else if (txt.startsWith("re")) return tf ? "relu" : re_lu;
    else if (txt.startsWith("soft")) return tf ? "softmax" : soft_max;
    else return tf ? "linear" : x => x;
}

/**
 * Activate a neural network
 * @param {number[]} x The vector
 * @param {number[][][]} w The weights (object or matrix)
 * @param {any} act The activation function
 * @returns {any}
 */
export function activate_nn(x = [0], w = [[[0]]], act = log_it) {
    let g = [];
    if (!is_vec(act)) {
        for (let i = 0; i < w.length; i++) {
            if (typeof act == "string") g.push(str_to_act(act));
            else g.push(act);
        }
    }
    else {
        for (let i = 0; i < w.length; i++) {
            if (i < act.length) {
                if (typeof act[i] == "string") g.push(str_to_act(act[i]));
                else g.push(act[i]);
            }
            else {
                if (typeof act[act.length - 1] == "string") g.push(str_to_act(act[act.length - 1]));
                else g.push(act[act.length - 1]);
            }
        }
    }
    let at = w.reduce((s, wi, i) => activate_layer(s, wi, g[i]), x);
    return at.length == 1 ? at[0] : at;
}

/**
 * Apply activation function to a vector
 * @param {number[][]} x The matrix
 * @param {any} w The weights (object or matrix)
 * @param {any} activation The activation function
 * @returns 
 */
export function activate_vec(x = [[0]], w = [[[0]]], activation = log_it, auc) {
    return x.map(i => activation(i, w, auc));
}

/**
 * Apply activation function to a vector
 * @param {number[][][]} x The matrix
 * @param {any} w The weights (object or matrix)
 * @param {function} activation The activation function
 * @returns 
 */
export function activate_mat(x = [[[0]]], w = [[[0]]], activation = log_it, auc) {
    return x.map(xi => xi.map(xij => activation(xij, w, auc)));
}

export function activate_log_page(test = "canvas_log", weights = "log_weights", act = "act_log", label = "class_log", d0 = "d1_0", d1 = "d2_0", digit = "digit_log", feature = "feature_log") {
    set_str("", [act, label, digit]);
    let objects = get_canvas_objects(test);
    let list = get_object_by_type(objects, "grid");
    let digit0 = get_str(d0, "0", true);
    let digit1 = get_str(d1, "1", true);
    if (list.length) {
        let x = flatten(list[0].mat);
        let w = str_to_vec(get_str(weights, "", true), false);
        let c = activate_logistic(x, { w: w });
        let lab = Math.round(c);
        set_str([String(round(c, 2)), String(lab), (lab == 1 ? digit1 : digit0), vec_to_str_line(x)], [act, label, digit, feature]);
    }
}

export function activate_nn_page(test = "canvas_nn", in_weights = "in_weights", out_weights = "out_weights", act = "act_nn", label = "class_nn", d0 = "d1_0", d1 = "d2_0", digit = "digit_nn", feature = "feature_nn") {
    set_str("", [act, label, digit]);
    let objects = get_canvas_objects(test);
    let list = get_object_by_type(objects, "grid");
    let digit0 = get_str(d0, "0", true);
    let digit1 = get_str(d1, "1", true);
    if (list.length) {
        let x = flatten(list[0].mat);
        let w1 = str_to_mat_line(get_str(in_weights, "", true), false);
        let w2 = transpose(str_to_vec(get_str(out_weights, "", true), false));
        let c = activate_nn(x, [w1, w2]);
        let lab = Math.round(c);
        set_str([String(round(c, 2)), String(lab), (lab == 1 ? digit1 : digit0), vec_to_str_line(x)], [act, label, digit, feature]);
    }
}

export function activate_tree_page(fields = "feature", number = "10", test = "tree", tree = "tree", output = "output", feature = "feature") {
    set_str("", output);
    let m = get_num(number, 10, false);
    let item = str_to_vec(get_str(test, "", true));
    for (let i = 0; i < item.length; i++) set_str(item[i], fields + (i + 1));
    if (item.length != m) {
        item = rep(0, m);
        for (let i = 0; i < m; i++) item[i] = get_num(fields + (i + 1), 0, false, true);
    }
    let d_tree = list_to_d_tree(get_str(tree, "", true).split("\n"));
    let a = classify_d_tree(item, { tree: d_tree });
    set_str(a, output);
    set_str(vec_to_str_line(item), feature);
}

/**
 * (Not) update w
 * @param {number[][]} x X 
 * @param {number[]} y Y
 * @param {any} w The weights  
 * @param {any} param The parameters
 * @returns {any}
 */
export function update_none(x = [[0]], y = [0], w = { w: [0] }, param = {}) {
    return w;
}

/**
 * Iterative training ML
 * @param {number[][]} x Items
 * @param {number[]} y Labels
 * @param {function} update_one Update once
 * @param {object} param Parameter
 * @returns 
 */
export function train_iterative(x = [[0]], y = [0], update_one = update_none, param = { alpha: 0.1, initial: { w: [0] }, max_iter: 100, scale: false }) {
    let xs = x;
    let w = param.initial;
    let scale;
    if (param.scale && !w.scale) {
        scale = ext_by_col(x);
        xs = scale_mat_by_col(x, scale, [0, 1]);
    }
    if (w.scale) scale = w.scale;
    w.scale = undefined;
    let iter = param.max_iter || 100;
    let n = param.batch ? param.batch : x.length;
    let sq = seq(0, n - 1, 1);
    for (let i = 0; i < iter; i++) {
        if (i % n == 0 && param.stochastic) sq = shuffle(sq);
        param.index = sq[i % n];
        w = update_one(xs, y, w, param);
    }
    w.scale = scale;
    return w;
}

/**
 * RBF kernel
 * @param {number[]|number[][]} x Vector
 * @param {number[]} xp Other vector
 * @param {number} sigma Sd 
 */
export function rbf_kernel(x = [], xp = [], sigma = 1) {
    if (is_mat(x)) return gram_matrix(x, ((x, xp) => rbf_kernel(x, xp, sigma)));
    else return Math.exp(-1 / (2 * sigma * sigma) * dist_sq(x, xp));
}

/**
 * Polynomial kernel
 * @param {number[]|number[][]} x Vector
 * @param {number[]} xp Other vector
 * @param {number} n Degree
 * @param {number} r constant 
 */
export function poly_kernel(x = [], xp = [], n = 2, r = 1) {
    if (is_mat(x)) return gram_matrix(x, ((x, xp) => poly_kernel(x, xp, n, r)));
    else return Math.pow(vec_dot(x, xp) + r, n);
}

/**
 * Linear kernel
 * @param {number[]|number[][]} x Vector
 * @param {number[]} xp Other vector
 */
export function linear_kernel(x = [], xp = []) {
    if (is_mat(x)) gram_matrix(x, linear_kernel);
    else return vec_dot(x, xp);
}

/**
 * Gram matrix
 * @param {number[][]} x List of items
 * @param {function} kernel Kernel function
 * @returns 
 */
export function gram_matrix(x = [[]], kernel = (x, y) => vec_dot(x, y)) {
    let n = x.length;
    let gram = rep(0, n, n);
    for (let i = 0; i < n; i++) {
        gram[i][i] = kernel(x[i], x[i]);
        for (let j = i + 1; j < n; j++) {
            gram[i][j] = kernel(x[i], x[j]);
            gram[j][i] = gram[i][j];
        }
    }
    return gram;
}

/**
 * Update ML related parameters
 * @param {object} o 
 * @param {number[][]} x 
 * @param {number[]} y 
 */
export function update_ml_parameters(o = {}, x = [[]], y = []) {
    o.n = get_num([o.n, x.length, y.length], 0);
    o.m = get_num([o.m, x[0].length], 0);
    o.k = get_num([o.k, n_cat(y)], 0);
}

export function bf_gs_mle(x = [[0]], y = [0], w0 = [0], likelihood = soft_max_likelihood, param = {}) {
    let m = x[0].length;
    let k = n_cat(y);
    if (!w0 || w0.length != (m + 1) * (k - 1)) w0 = rep(0, (m + 1) * (k - 1));
    let f = function (w) {
        let wp = reshape(w, k, m + 1, 0, false);
        return x.reduce((s, xi, i) => s - Math.log(likelihood(xi, y[i], wp)), 0);
    };
    let df = w => grad(f, w);
    let sol = optimize(f, df, w0, "BF-GS", "inexact", param.max_it || 100, param.eps || 0.0001);
    return { w: reshape(sol.x, k, m + 1, 0, false), w0: reshape(w0, k, m + 1, 0, false), sol: sol };
}

export function train_svm_kernel(x = [[0]], y = [0], param = { kernel: (x, y) => 0 }) {
    let c = param.c || 1;
    let tol = param.tol || 0.001;
    let mit = param.mit || x.length;
    let m = x.length;
    let ps = 0;
    let nca = 0;
    let oai, oaj, ai, aj, ei, ej, yi, yj, l, h, sp, eta, b1, b2;
    let w = {};
    w.x = x;
    w.y = y;
    w.w = rep(0, m);
    w.b = 0;
    let gram = param.gram || gram_matrix(x, param.kernel);
    w.kernel = param.kernel;
    w.gram = gram;
    while (ps < mit) {
        nca = 0;
        for (let i = 0; i < m; i++) {
            yi = 2 * y[i] - 1;
            ei = activate_svm_kernel(x[i], w) - yi;
            ai = w.w[i];
            if ((yi * ei < -tol && ai < c) || (yi * ei > tol && ai > 0)) {
                let j = rand_int_not(0, m, i);
                yj = 2 * y[j] - 1;
                ej = activate_svm_kernel(x[j], w) - yj;
                aj = w.w[j];
                oai = ai;
                oaj = aj;
                if (yi != yj) {
                    l = Math.max(0, aj - ai);
                    h = Math.min(c, c + aj - ai);
                }
                else {
                    l = Math.max(0, ai + aj - c);
                    h = Math.min(c, ai + aj);
                }
                if (l == h) sp = true;
                if (!sp) eta = 2 * gram[i][j] - gram[i][i] - gram[j][j];
                else eta = -1;
                if (eta >= 0) sp = true;
                if (!sp) aj = clamp(aj - yj * (ei - ej) / eta, l, h);
                if (Math.abs(aj - oaj) < 0.00001) sp = true;
                if (!sp) {
                    ai = ai + yi * yj * (oaj - aj);
                    b1 = w.b - ei - yi * (ai - oai) * gram[i][i] - yj * (aj - oaj) * gram[i][j];
                    b2 = w.b - ej - yi * (ai - oai) * gram[i][j] - yj * (aj - oaj) * gram[j][j];
                    w.w[i] = ai;
                    w.w[j] = aj;
                    if (ai > 0 && ai < c) w.b = b1;
                    else if (ai > 0 && ai < c) w.b = b2;
                    else w.b = 0.5 * (b1 + b2);
                    nca++;
                }
            }
        }
        if (nca == 0) ps++;
        else ps = 0;
        console.log(ps);
    }
    return w;
}

/**
 * Activate SVM with kernel
 * @param {number[]} x The item
 * @param {object} w The model
 * @returns 
 */
export function activate_svm_kernel(x = [0], w = { w: [], kernel: (x, y) => 0 }) {
    return w.y.map((s, yi, i) => s + w[i] * (2 * yi - 1) * w.kernel(w.x[i], x), 0) + w.b;
}

/**
 * Classify SVM with kernel
 * @param {number[]} x The item
 * @param {object} w The model
 * @returns 
 */
export function classify_svm_kernel(x = [0], w = { w: [], kernel: (x, y) => 0 }) {
    return (activate_svm_kernel(x, w) > 0 ? 1 : 0);
}

/**
 * Train percept-tron training
 * @param {number[][]} x Items
 * @param {number[]} y Labels
 * @param {object} param Parameter
 * @returns 
 */
export function train_percept(x = [[0]], y = [0], param = { alpha: 0.1, initial: { w: [0] }, max_iter: 100, scale: false }) {
    if (!param.initial || !param.initial.w || param.initial.w.length != x[0].length + 1) param.initial = { w: rand(-1, 1, x[0].length + 1) };
    return train_iterative(x, y, update_percept, param);
}

export function update_percept_one(x = [[0]], y = [0], w = { w: [0] }, i = 0, param = { alpha: 0.1 }) {
    let xs = x[i];
    if (w.scale) xs = scale_vec(xs, w.scale, [0, 1]);
    let ai = vec_dot(w.w, xs, 1) >= 0 ? 1 : 0;
    let nw = vec_add(w.w, xs, 1, - param.alpha * (ai - y[i]));
    nw[nw.length - 1] -= param.alpha * (ai - y[i]);
    return { w: nw, scale: w.scale };
}

export function update_percept(x = [[0]], y = [0], w = { w: [0] }, param = { alpha: 0.1 }) {
    let list = param.batch ? seq(param.index || 0, (param.index || 0 + param.batch - 1) % x.length, 1) : (param.stochastic ? [param.index] : seq(0, x.length));
    let nw = w;
    for (let i of list) nw = update_percept_one(x, y, nw, i, param);
    return nw;
}

export function train_logistic(x = [[0]], y = [0], param = { alpha: 0.1, initial: { w: [0] }, max_iter: 100, scale: false }) {
    if (!param.initial || !param.initial.w || param.initial.w.length != x[0].length + 1) param.initial = { w: rep(0, x[0].length + 1) };
    return train_iterative(x, y, update_logistic_batch, param);
}

export function k_fold_validation(x = [[0]], y = [0], k = 10, trainer = (x, y, param) => { }, classifier = (x, w) => 0, param = {}) {
    let correct = rep(0, y.length);
    let accuracy = rep(0, k);
    let n = Math.floor(Math.min(x.length, y.length) / k);
    for (let i = 0; i < k; i++) {
        let s = seq(i * n, (i + 1) * n - 1, 1);
        let train = get_row(x, s, true);
        let test = get_row(x, s);
        let train_y = get_row(y, s, true);
        let test_y = get_row(y, s);
        let model = trainer(train, train_y, param);
        let yh = classify_vec(test, model, classifier);
        accuracy[i] = count_equal(test_y, yh);
        set_row(correct, s, yh);
    }
    return ({ correct: correct, accuracy: accuracy });
}

export function train_nn(x = [[0]], y = [0], units = [x[0].length]) {
    let m = x[0].length;
    let nl = units.length;
    let w = [];
    w.push(rand(-1, 1, m, units[0]));
    for (let i = 1; i < units.length; i++) w.push(rand(-1, 1, units[i - 1], units[i]));
    w.push(rand(units[nl - 1], 2));
    return w;
}

export function train_svm(x = [[0]], y = [0]) {
    let m = x[0].length;
    let w = rand(-1, 1, m + 1);
    let eta = 1;
    let lam = 0.1;
    for (let t = 0; t < 20; t++) {
        for (let i in x) {
            eta = 1 / (lam * t);
            if (y[i] * vec_dot(w, x[i], 1) < 1) w = vec_add(w, x[i], (1 - eta * lam), (eta * y[i]));
            else w = vec_add(w, x[i], (1 - eta * lam), 0);
        }
    }
    return w;
}

export function train_knn(x = [[0]], y = [0], k = 1, param = { l: 2 }) {
    return { x: x, y: y, k: k, l: param.l || 2 };
}

export function classify_percept(x = [0], w = { w: rep(0, x.length + 1) }) {
    if (w.scale) return vec_dot(scale_vec(x, w.scale, [0, 1]), w.w, 1) > 0 ? 1 : 0;
    else return vec_dot(x, w.w, 1) > 0 ? 1 : 0;
}

export function prob_classify_logistic(x = [0], w = { w: [0] }) {
    return activate_logistic(x, w);
}

export function classify_logistic(x = [0], w = { w: [0] }) {
    return prob_classify_logistic(x, w) <= 0.5 ? 0 : 1;
}

export function classify_soft_max(x = [0], w = [[0]]) {
    return arg_max(activate_soft_max(x, w));
}

export function classify_nn(x = [0], w = [[[0]]], activation = log_it) {
    let act = activate_nn(x, w, activation);
    return is_vec(act) ? arg_max(act) : Math.round(act);
}

export function activate_knn(x = [0], w = { x: [[0]], y: [0], k: 1, l: 2 }) {
    return arg_min_k(w.x.map(i => dist(x, i, w.l)), w.k).map(i => w.y[i]);
}

export function classify_knn(x = [0], w = { x: [[0]], y: [0], k: 1, l: 2 }) {
    return mode(activate_knn(x, w));
}

export function prob_classify_knn(x = [0], w = { x: [[0]], y: [0], k: 1, l: 2 }) {
    return hist(activate_knn(x, w), n_cat(w.y), true, true);
}

export function classify_guess(x = [0], w = {}) {
    return rand_int(0, 1);
}

export function roc_curve(prob = [], yt = []) {
    let num = hist(yt, 2, true);
    let tp = 0;
    let fp = 0;
    let last_tp = 0;
    let n = yt.length;
    let pb = is_mat(prob) ? prob.map(pi => pi[1]) : prob;
    let arg = arg_sort(pb);
    let y = get_col(yt, arg);
    let c = get_col(pb, arg);
    let list = [];
    for (let i = 0; i < n; i++) {
        if (i > 1 && c[i] != c[i - 1] && y[i] == 0 && tp > last_tp) {
            list.push([fp / num[0], tp / num[1]]);
            last_tp = tp;
        }
        if (y[i] == 1) tp++;
        else fp++;
    }
    list.push([fp / num[0], tp / num[1]]);
    return list;
}

/**
 * Classify matrix of vectors
 * @param {number[][]|number[]} x Data
 * @param {any} w Model
 * @param {function} classifier 
 * @param {any} aux Auxiliary parameters
 * @returns {any[]}
 */
export function classify_vec(x = [[0]], w = [[[0]]], classifier = classify_guess, aux = []) {
    if (is_mat(x)) return x.map(xi => classifier(xi, w, aux));
    else return x.map(xi => classifier([xi], w, aux));
}

/**
 * Classify matrix of vectors
 * @param {number[][][]|number[][]} x Data
 * @param {any} w Model
 * @param {function} classifier 
 * @param {any} aux Auxiliary parameters
 * @returns {number[][]|number[][][]}
 */
export function classify_mat(x = [[[0]]], w = [[[0]]], classifier = classify_guess, aux = []) {
    if (is_a3(x)) return x.map(xi => xi.map(xii => classifier(xii, w, aux)));
    else return x.map(xi => xi.map(xii => classifier([xii], w, aux)));
}
//#endregion

//#region Learning Analytics
/**
 * Convert [2, 1, 0] to [0, 0, 1]
 * @param {number[]} ones Zeroes and ones
 * @returns {any}
 */
export function one_hot_to_index_list(ones = []) {
    let list = [];
    for (let i in ones) {
        for (let j = ones[i]; j > 0; j--) list.push(Number(i));
    }
    return list;
}

export function precision_recall(y = [], yh = []) {
    let table = hist_switch(y, yh);
    let tn = table[0][0];
    let tp = table[1][1];
    let fp = table[0][1];
    let fn = table[1][0];
    return { accuracy: (tp + tp) / (tn + tp + fp + fn), precision: tp / (tp + fp), recall: tp / (tp + fn) };
}
//#endregion

//#region Search
/**
 * Conversion short search name to full name
 * @param {string} ori Short version
 * @param {boolean} full Whether to use full name 
 * @returns 
 */
export function search_name(ori = "", full = true) {
    let text = "";
    let short = ori.toLowerCase();
    if (short == "bfs") text = "BFS (Breadth First Search)";
    else if (short == "dfs") text = "DFS (Depth First Search)";
    else if (short == "ids") text = "IDS (Iterative Deepening Search)";
    else if (short == "a") text = "A (A Search)";
    else if (short == "a*") text = "A* (A Star Search)";
    else if (short == "greedy") text = "Greedy (Best First Greedy Search)";
    else if (short == "ucs") text = "UCS (Uniform Cost Search)";
    if (text) return full ? text : text.substring(0, text.indexOf(" ("));
    else return "";
}

/**
 * Convert 1 to first, 2 to second ...
 * @param {number} n Number
 */
export function nth(n) {
    if (n < 13) {
        let list = ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
        return list[n];
    }
    else {
        let list = ["th", "st", "nd", "rd", "th", "th", "th", "th", "th", "th"];
        return n + list[n % 10];
    }
}

export function hill_climbing_step(x = [0, 0], f = (x, y) => 0) {
    let m = x.length;
    let min = f(...x);
    let arg_min = x;
    let cur_x = [];
    let cur_f = 0;
    for (let j = 0; j < m; j++) {
        for (let k of [-1, 1]) {
            cur_x = incr(x, j, k);
            cur_f = f(...cur_x);
            if (cur_f < min) {
                arg_min = cur_x;
                min = cur_f;
            }
        }
    }
    return arg_min;
}

export function hill_climbing(x = [0, 0], f = (x, y) => 0) {
    let cur = [];
    while (cur != x) {
        cur = hill_climbing_step(x, f);
        x = cur;
    }
    return x;
}

export function genetic_cross(x1 = [0], x2 = [0], d = 0) {
    let c1 = x1.map((xi, i) => i <= d ? xi : x2[i]);
    let c2 = x2.map((xi, i) => i <= d ? xi : x1[i]);
    return [c1, c2];
}

export function geometric_median(x = [[0]], data = true) {
    let n = x.length;
    let m = x[0].length;
    let y = rep(0, m);
    let sum = 0;
    for (let i = 0; i < n; i++) {

    }
}

/**
 * Satisfy the constraint c x <= b
 * @param {number[]} x The point
 * @param {number[][]} c The constraints
 * @param {number[]} b The bounds
 * @param {number} tor The tolerance
 * @returns {boolean}
 */
export function satisfy_constraint(x = [0], c = [[0]], b = [0], tor = 0) {
    let s = 0;
    for (let i = 0; i < c.length; i++) {
        s = vec_dot(c[i], x);
        if (s > b[i] + tor) return false;
    }
    return true;
}

/**
 * Project x onto the c x <= b
 * @param {number[]} x The point
 * @param {number[][]} c The constraints
 * @param {number[]} b The bounds
 * @param {boolean} inn Whether to use inside or outside
 * @param {number} max The maximum number of iterations
 * @returns {number[]} The projected point
 */
export function alternating_projection(x = [0, 0], c = [[0, 0]], b = [0], inn = true, max = 100) {
    let y = clone(x);
    return y;
}

/**
 * Pad zero to a vector
 * @param {any[]} x The vector
 * @param {number} n The length after padding
 * @param {any} zero The value to pad
 * @param {boolean} force Whether to force padding even if x is already long enough
 * @param {boolean} front Whether to pad at the front or back
 * @returns {any[]}
 */
export function pad_zero(x = [0], n = 1, zero = 0, force = true, front = false) {
    if (is_mat(x)) return x.map(xi => pad_zero(xi, n, zero, force, front));
    else {
        let y = rep(zero, force ? n : Math.max(n, x.length));
        if (front) {
            for (let i = 0; i < x.length; i++) y[n - x.length + i] = x[i];
        } else {
            for (let i = 0; i < x.length; i++) y[i] = x[i];
        }
        return y;
    }
}

/**
 * Fill a range of a vector with a specific value
 * @param {number[]} x The vector
 * @param {number} a The start index
 * @param {number} b The end index
 * @param {number} zero The value to fill with
 * @param {boolean} copy Whether to copy the vector or modify in place
 * @returns {number[]}
 */
export function fill_zero(x = [0], a = 0, b = 1, zero = 0, copy = true) {
    let y = copy ? clone(x) : x;
    for (let i = a; i <= b; i++) y[i] = zero;
    return y;
}

export function maze_page() {
    let maze = rand_hyper_maze([100, 100]);
    plot_maze_three(maze, "maze");
}

export function plot_maze_three(maze = [], plot = "", color = ["red", "green", "blue"], scale = 1) {
    let obj = [];
    let succ = "";
    let dots = [];
    let thick = scale / 20;
    let rgb = str_to_rgb(color);
    let mc = [0, 0, 0];
    let n = maze.length;
    let m = maze[0].length;
    let l = is_a3(maze) ? maze[0][0].length : 1;
    if (is_mat(rgb)) mc = rgb[Math.floor(rgb.length / 2)];
    else mc = [...rgb, 1];
    let wall = l > 1 ? zeros([n, m, l, 3], 0) : zeros([n, m, 2], 0);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            if (is_vec(maze[i][j])) {
                for (let k = 0; k < maze[i][j].length; k++) {
                }
            }
            else {
                wall[i][j][0] = dots.length;
                wall[i][j][1] = dots.length + 1;
                dots.push([(i + 0.5) * scale, (j) * scale, 0, 0, 0, 0, 0, thick, scale, scale]);
                dots.push([(i) * scale, (j + 0.5) * scale, 0, 0, 0, 0, 0, scale, thick, scale]);
                if (i == 0) dots.push([(i - 0.5) * scale, (j) * scale, 0, 0, 0, 0, 0, thick, scale, scale]);
                if (j == 0) dots.push([(i) * scale, (j - 0.5) * scale, 0, 0, 0, 0, 0, scale, thick, scale]);
            }
        }
    }
    for (let i = 0; i < maze.length; i++) {
        for (let j = 0; j < maze[i].length; j++) {
            if (maze[i][j].includes("D")) fill_zero(dots[wall[i][j][0]], 7, 9, 0.01, false);
            if (maze[i][j].includes("R")) fill_zero(dots[wall[i][j][1]], 7, 9, 0.01, false);
        }
    }
    let cur = [0, 0, 0, 0];
    obj.push({ type: "camera", x0: (n - 1) / 2, y0: (m - 1) / 2, z0: Math.max(n, m) * 1.25, x1: (n - 1) / 2, y1: (m - 1) / 2, z1: 0 });
    obj.push({ type: "batch", pts: dots, shape: "box", color: rgb_to_str(mc) });
    three_paint("maze", obj);
}

export function rand_hyper_maze(size = [1, 1]) {
    let nd = size.length;
    if (nd < 2 || nd > 4) return [];
    let nt = vec_prod(size) + 1;
    let maze = zeros(size, "");
    let names = ["U", "D", "L", "R", "F", "B", "T", "Y"];
    let dir = ud_lr_dir(nd, false);
    let sq = seq(0, dir.length - 1, 1);
    let stack = [rep(0, nd)];
    let cur = stack[0];
    let nex = stack[0];
    let ct = 0;
    let ind = 0;
    let obj = [];
    while (stack.length && ct < nt) {
        cur = stack.pop();
        ct++;
        shuffle(sq);
        for (let i = 0; i < dir.length; i++) {
            ind = sq[i];
            nex = vec_add(cur, dir[ind]);
            if (nex.reduce((s, si, j) => s && is_between(si, 0, size[j] - 1), true) && get_in(maze, nex) == "") {
                set_in(maze, cur, names[ind], true);
                set_in(maze, nex, names[ind + (1 - ind % 2) * 2 - 1], true);
                stack.push(nex);
            }
        }
    }
    return maze;
}

/**
 * Construct maze successor list based on string
 * @param {string[][]} suc String successors
 * @returns {number[][][][]}
 */
export function get_suc_pos(suc = [[""]]) {
    let maze = rep(0, suc.length, suc[0].length);
    for (let i = 0; i < suc.length; i++) {
        for (let j = 0; j < suc[i].length; j++) {
            maze[i][j] = [];
            if (suc[i][j].includes("D") && i < suc.length - 1) maze[i][j].push([i + 1, j]);
            if (suc[i][j].includes("L") && j > 0 && j >= suc[i].length / 2) maze[i][j].push([i, j - 1]);
            if (suc[i][j].includes("R") && j < suc[0].length - 1) maze[i][j].push([i, j + 1]);
            if (suc[i][j].includes("L") && j > 0 && j < suc[i].length / 2) maze[i][j].push([i, j - 1]);
            if (suc[i][j].includes("U") && i > 0) maze[i][j].push([i - 1, j]);
        }
    }
    return maze;
}

export function maze_heuristic(h = 1, w = 1, gh = h - 1, gw = (w - 1) / 2, l = 1) {
    let d = rep(0, h, w);
    for (let i = 0; i < h; i++) {
        for (let j = 0; j < w; j++) {
            d[i][j] += dist([i, j], [gh, gw], l);
        }
    }
    return d;
}

/**
 * Generate a maze
 * @param {number} h Height
 * @param {number} w Width
 * @param {number} iy Initial y
 * @param {number} ix Initial x
 * @param {number} oy End y
 * @param {number} ox End x
 * @returns 
 */
export function rand_maze(h = 1, w = 1, iy = -1, ix = Math.floor((w - 1) / 2), oy = h, ox = ix) {
    let maze = [];
    let line = [];
    for (let i = 0; i < h; i++) {
        line = ["+"];
        for (let j = 0; j < w; j++) line.push("--", "+");
        maze.push(line);
        line = ["|"];
        for (let j = 0; j < w; j++) line.push("**", "|");
        maze.push(line);
    }
    line = ["+"];
    for (let j = 0; j < w; j++) line.push("--", "+");
    maze.push(line);
    recursive_backtrack(maze, oy, ox, iy, ix);
    let text = "";
    for (let i = 0; i < maze.length; i++) {
        for (let j = 0; j < maze[i].length; j++) text += maze[i][j];
        text += "\n";
    }
    return text;
}

export function recursive_backtrack(maze = [[""]], i = 0, j = 0, y = 0, x = 0) {
    let cy = i * 2 + 1;
    let cx = j * 2 + 1;
    if (cy > 0 && cx > 0 && cy < maze.length && cx < maze[cy].length) maze[cy][cx] = "  ";
    let list = shuffle([[i - 1, j], [i, j - 1], [i + 1, j], [i, j + 1]]);
    for (let li of list) {
        let ny = li[0] * 2 + 1;
        let nx = li[1] * 2 + 1;
        let my = (ny + cy) / 2;
        let mx = (nx + cx) / 2;
        if (ny == y * 2 + 1 && nx == x * 2 + 1) maze[my][mx] = replace(maze[my][mx], ["|", "-"], " ");
        else if (ny > 0 && nx > 0 && ny < maze.length && nx < maze[ny].length) {
            if (maze[ny][nx] == "**") {
                maze[my][mx] = replace(maze[my][mx], ["|", "-"], " ");
                recursive_backtrack(maze, li[0], li[1], y, x);
            }
        }
    }
    return maze;
}

export function parse_maze(maze = [""]) {
    let h = Math.floor((maze.length - 1) / 2);
    if (maze.length <= 0 || maze[0].length <= 0) return "Empty maze.";
    maze = maze.map(mi => mi.trim());
    let w = Math.floor((maze[0].length - 1) / 3);
    let list = rep("", h, w);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let i = 2 * y + 1;
            let j = 3 * x + 1;
            for (let ik = -1; ik <= 1; ik++) {
                if (!maze[i + ik].length || maze[i + ik].length < maze[0].length) return "Row " + y + " (line " + i + ") of the maze has a different number of characters from the other rows.";
            }
            if (maze[i].charAt(j) != " " || maze[i].charAt(j + 1) != " ") return "The center of row " + y + " column " + x + " (line " + i + " characters " + j + ", " + (j + 1) + ") of the maze is not empty.";
            if (maze[i - 1].charAt(j) == " ") list[y][x] += "U";
            if (maze[i + 1].charAt(j) == " ") list[y][x] += "D";
            if (maze[i].charAt(j - 1) == " ") list[y][x] += "L";
            if (maze[i].charAt(j + 2) == " ") list[y][x] += "R";
        }
    }
    return list;
}

export function sudoku(x = [[]], max_iter = x.length * x.length) {
    let n = x.length;
    let m = Math.floor(Math.sqrt(n));
    let grid = x.map(xi => xi.map(xij => (xij ? [xij] : seq(1, 9, 1))));
    let count = 0;
    let prev = 0;
    let g = 0;
    let cur = [];
    let ind = 0;
    let a = 0;
    let b = 0;
    let t = 0;
    while (t < max_iter) {
        count = 0;
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (grid[i][j].length == 0) grid[i][j] = [-1];
                if (grid[i][j].length == 1 && grid[i][j] != -1) {
                    g = grid[i][j][0];
                    for (let k = 0; k < n; k++) {
                        cur = grid[k][j];
                        ind = cur.indexOf(g);
                        if (ind >= 0 && k != i) cur.splice(ind, 1);
                        cur = grid[i][k];
                        ind = cur.indexOf(g);
                        if (ind >= 0 && k != j) cur.splice(ind, 1);
                        a = i - i % m + k % m;
                        b = j - j % m + Math.floor(k / m);
                        cur = grid[a][b];
                        ind = cur.indexOf(g);
                        if (ind >= 0 && (a != i || b != j)) cur.splice(ind, 1);
                    }
                    count++;
                }
            }
        }
        t++;
        if (prev == count) break;
        else prev = count;
    }
    console.log(t);
    return grid.map(gi => gi.map(gij => (gij.length == 1 ? gij[0] : 0)));
}

/**
 * Search explored sequence
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {number} start Initial state
 * @param {number[]} end Goal states
 * @param {string[]} name The name of the states
 * @returns {any}
 */
export function search_explored(graph = [[0]], type = "bfs", start = 0, end = [graph.length - 1], name = seq(0, graph.length - 1, 1)) {
    let q = [start];
    let level = [0];
    let pop = -1;
    let sq = [];
    let c = [];
    let l = 0;
    let depth = max_depth(graph, start);
    let repeat = false;
    while (q.length > 0 && !end.includes(pop) && l <= depth + 1) {
        if (type == "bfs") pop = bfs_search_step(graph, q, sq, c);
        else if (type == "dfs") pop = dfs_search_step(graph, q, sq, c);
        else if (type == "ids") {
            pop = ids_search_step(graph, start, end, q, sq, c, level, l);
            l++;
        }
    }
    return get_i(name, sq);
}

/**
 * Search explored sequence
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {number} start Initial state
 * @param {number[]} end Goal states
 * @param {string[]} name The name of the states
 * @returns {any}
 */
export function search_explored_heuristic(graph = [[0]], type = "ucs", start = 0, end = [graph.length - 1], repeat = true, name = seq(0, graph.length - 1, 1)) {
    let q = [{ v: start, g: 0, h: graph[start][start], gh: graph[start][start], back: -1 }];
    let pop = -1;
    let sq = [];
    let c = [];
    let l = 0;
    let depth = max_depth(graph, start);
    while (q.length > 0 && !end.includes(pop) && l <= depth + 1) {
        if (type == "ucs") pop = ucs_search_step(graph, q, sq, c, repeat);
        else if (type == "greedy") pop = greedy_search_step(graph, q, sq, c, repeat);
        else pop = a_star_search_step(graph, q, sq, c, repeat);
        l++;
        depth++;
    }
    return get_i(name, sq);
}

/**
 * Iterative Deepening Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {number[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function ids_search_step(graph = [[0]], start = 0, end = [graph.length - 1], q = [], sq = [], c = [], level = [], depth = -1) {
    let pop = -1;
    while (q.length > 0 && !end.includes(pop)) pop = dfs_search_step(graph, q, sq, c, level, depth);
    q.length = 0;
    level.length = 0;
    c.length = 0;
    q.push(start);
    level.push(0);
    return pop;
}

/**
 * Shift with default value
 * @param {any[]} q List 
 * @param {any} def The default 
 * @returns {any}
 */
export function dequeue(q = [], def = -1) {
    let i = q.shift();
    if (i == undefined) return def;
    else return i;
}

/**
 * Breadth First Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {number[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function bfs_search_step(graph = [[0]], q = [], sq = [], c = [], level = [], limit = -1) {
    let pop = dequeue(q, -1);
    if (pop >= 0) {
        let l = level.shift();
        for (let t = 0; t < graph[pop].length; t++) {
            if (t != pop && graph[pop][t] && !c.includes(t) && (limit == -1 || l < limit)) {
                q.push(t);
                c.push(t);
                level.push(l + 1);
            }
        }
        sq.push(pop);
    }
    return pop;
}

/**
 * Depth First Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {number[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function dfs_search_step(graph = [[0]], q = [], sq = [], c = [], level = [], limit = -1) {
    let pop = dequeue(q, -1);
    if (pop >= 0) {
        let l = level.shift();
        if (graph[pop] && graph[pop].length) {
            for (let t = graph[pop].length - 1; t >= 0; t--) {
                if (t != pop && graph[pop][t] && !c.includes(t) && (limit == -1 || l < limit)) {
                    q.unshift(t);
                    c.push(t);
                    level.unshift(l + 1);
                }
            }
        }
        sq.push(pop);
    }
    return pop;
}

/**
 * Uniform Cost Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {object[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function ucs_search_step(graph = [[0]], q = [], sq = [], c = [], repeat = true) {
    let item = q.shift();
    let pop = item.v;
    if (graph[pop] && graph[pop].length) {
        for (let t = 0; t < graph[pop].length; t++) {
            if (t != pop && graph[pop][t]) {
                let pushed = false;
                let value = item.g + graph[pop][t];
                for (let i = 0; i < q.length; i++) {
                    if (!pushed && q[i].g > value) {
                        q.splice(i, 0, { v: t, g: value });
                        if (c.length && c.length > t) c[t] = pop;
                        pushed = true;
                    }
                    if (!repeat && q[i].v == t) {
                        if (q[i].g > value) q.splice(i, 1);
                        else pushed = true;
                    }
                }
                if (!pushed) q.push({ v: t, g: value });
            }
        }
    }
    sq.push(pop);
    return item;
}

/**
 * Greedy Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {object[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function greedy_search_step(graph = [[0]], q = [], sq = [], c = [], repeat = true) {
    let item = q.shift();
    let pop = item.v;
    if (graph[pop] && graph[pop].length) {
        for (let t = 0; t < graph[pop].length; t++) {
            if (t != pop && graph[pop][t]) {
                let pushed = false;
                let value = graph[t][t];
                for (let i = 0; i < q.length; i++) {
                    if (!pushed && q[i].h > value) {
                        q.splice(i, 0, { v: t, h: value });
                        if (c.length && c.length > t) c[t] = pop;
                        pushed = true;
                    }
                    if (!repeat && q[i].v == t) {
                        if (q[i].h > value) q.splice(i, 1);
                        else pushed = true;
                    }
                }
                if (!pushed) q.push({ v: t, h: value });
            }
        }
    }
    sq.push(pop);
    return item;
}

/**
 * Greedy Search step
 * @param {number[][]} graph The adjacency matrix: from ROW to COL
 * @param {object[]} q The current queue
 * @param {number[]} sq The current list
 * @param {number[]} c The searched list
 * @returns {any}
 */
export function a_star_search_step(graph = [[0]], q = [], sq = [], c = [], repeat = true) {
    let item = q.shift();
    let pop = item.v;
    if (graph[pop] && graph[pop].length) {
        for (let t = 0; t < graph[pop].length; t++) {
            if (t != pop && graph[pop][t]) {
                let pushed = false;
                let value_g = item.g + graph[pop][t];
                let value_h = graph[t][t];
                let value = value_g + value_h;
                for (let i = 0; i < q.length; i++) {
                    if (!pushed && q[i].gh > value) {
                        q.splice(i, 0, { v: t, g: value_g, h: value_h, gh: value });
                        if (c.length && c.length > t) c[t] = pop;
                        pushed = true;
                    }
                    if (!repeat && q[i].v == t) {
                        if (q[i].gh > value) q.splice(i, 1);
                        else pushed = true;
                    }
                }
                if (!pushed) q.push({ v: t, g: value_g, h: value_h, gh: value });
            }
        }
    }
    sq.push(pop);
    return item;
}

export function bfs_maze(suc = [[[[0, 0]]]], entry = [0, 0], goal = [0, 0]) {
    let searched = rep(-1, suc.length, suc[0].length);
    let t = 0;
    let pop = entry;
    let q = [entry];
    while (t <= suc.length * suc[0].length && (goal[0] < 0 || pop[0] != goal[0] || pop[1] != goal[1]) && q.length > 0) {
        pop = dequeue(q, [-1, -1]);
        let list = suc[pop[0]][pop[1]];
        for (let li of list) {
            if (searched[li[0]][li[1]] < 0) q.push(li);
        }
        searched[pop[0]][pop[1]] = t;
        t++;
    }
    return searched;
}

export function dfs_maze(suc = [[[[0, 0]]]], entry = [0, 0], goal = [0, 0]) {
    let searched = rep(-1, suc.length, suc[0].length);
    let t = 0;
    let pop = entry;
    let q = [entry];
    while (t <= suc.length * suc[0].length && (goal[0] < 0 || pop[0] != goal[0] || pop[1] != goal[1]) && q.length > 0) {
        pop = dequeue(q, [-1, -1]);
        let list = suc[pop[0]][pop[1]];
        for (let i = list.length - 1; i >= 0; i--) {
            let li = list[i];
            if (searched[li[0]][li[1]] < 0) q.unshift(li);
        }
        searched[pop[0]][pop[1]] = t;
        t++;
    }
    return searched;
}

export function a_star_maze(suc = [[[[0, 0]]]], entry = [0, 0], goal = [0, 0], l = 1) {
    let searched = rep(-1, suc.length, suc[0].length);
    let t = 0;
    let d = dist(entry, goal, l);
    let pop = entry;
    let q = [{ v: entry, g: 0, h: d, gh: d }];
    while (t <= suc.length * suc[0].length && (goal[0] < 0 || pop[0] != goal[0] || pop[1] != goal[1]) && q.length > 0) {
        let item = dequeue(q, { v: -1, g: -1, h: -1, gh: -1 });
        pop = item.v;
        let list = suc[pop[0]][pop[1]];
        for (let i = 0; i < list.length; i++) {
            let li = list[i];
            if (searched[li[0]][li[1]] < 0) {
                let g = item.g + 1;
                let h = dist(li, goal, l);
                let gh = g + h;
                let pushed = false;
                for (let k = 0; k < q.length; k++) {
                    if (q[k].gh > gh) {
                        q.splice(k, 0, { v: li, g: g, h: h, gh: gh });
                        pushed = true;
                        break;
                    }
                }
                if (!pushed) q.push({ v: li, g: g, h: h, gh: gh });
            }
        }
        searched[pop[0]][pop[1]] = t;
        t++;
    }
    return searched;
}
//#endregion

//#region Game Theory
/**
 * Compute the Nash for two player matrix game
 * @param {number[][][]} game Game in normal form 
 * @param {number[][]} support Which actions to mix
 * @param {boolean} one Whether to output only one NE
 * @returns {any}
 */
export function nash_two(game = [], support = [], one = true) {
    if (support.length) {
        let n0 = support[0].length;
        let n1 = support[1].length;
        let m0 = vec_sum(support[0]);
        let m1 = vec_sum(support[1]);
        let n = n0 + n1 + 3;
        let m = 3 * (m0 + m1) + 2;
        let a = [];
        let b = [];
        let ae = [];
        let be = [];
        let c = eye(n, n - 1, -1);
        let r = [];
        let e = [];
        for (let i = 0; i < n0; i++) {
            r = zeros(n);
            for (let j = 0; j < n1; j++) r[n0 + j] = game[i][j][0];
            r[n - 3] = -1;
            if (support[0][i]) {
                e = eye(n, i, -1);
                e[n - 1] = 1;
                a.push(e);
            }
            else a.push(eye(n, i, 1));
            b.push(0);
            ae.push(r);
            be.push(0);
        }
        ae.push(rep(1, n0).concat(zeros(n - n0)));
        be.push(1);
        for (let i = 0; i < n1; i++) {
            r = zeros(n);
            for (let j = 0; j < n0; j++) r[j] = game[j][i][1];
            r[n - 2] = -1;
            if (support[1][i]) {
                e = eye(n, n0 + i, -1);
                e[n - 1] = 1;
                a.push(e);
            }
            else a.push(eye(n, n0 + i, 1));
            b.push(0);
            ae.push(r);
            be.push(0);
        }
        ae.push(zeros(n0).concat(rep(1, n1), zeros(3)));
        be.push(1);
        let solution = solveLP(c, a, b, ae, be);
        if (solution[n - 1] > 0) return [get_i(solution, seq(0, n0 - 1, 1)), get_i(solution, seq(n0, n - 4, 1))];
        else return [];
    }
    else {
        let pw0 = power_set_index(game.length);
        let pw1 = power_set_index(game[0].length);
        pw0 = pw0.sort((a, b) => vec_sum(a) - vec_sum(b));
        pw1 = pw1.sort((a, b) => vec_sum(a) - vec_sum(b));
        let sol = [];
        let list = [];
        for (let i = 0; i < pw0.length; i++) {
            for (let j = 0; j < pw1.length; j++) {
                sol = nash_two(game, [pw0[i], pw1[j]]);
                if (sol.length) {
                    if (one) return sol;
                    else list.push(sol);
                }
            }
        }
        return list;
    }
}

export function fast_zs_nash(q = [[0]]) {
    let na = q.length;
    let nb = q[0].length;
    let pa = rep(1 / na, na);
    let pb = rep(1 / nb, nb);
    let mx = mat_max(q);
    let ct = count_equal(q, mx);
    if (ct == na * nb) return [pa, pb];
}

/**
 * Convert payoff to zero-sum game
 * @param {number[][]} x Game matrix
 * @returns {any}
 */
export function zero_sum_to_game(x = [[0]]) {
    return x.map(xi => xi.map(xij => [xij, -xij]));
}

/**
 * Find the pure Nash for two player game
 * @param {number[][][]} x The game
 * @returns {any}
 */
export function pure_nash_two(x = [[[0]]]) {
    let br = best_response(x);
    return br.map(bi => bi.map(bij => (bij[0] == 1 && bij[1] == 1) ? 1 : 0));
}

/**
 * Convert Nash to list of action pairs
 * @param {number[][]} ne The Nash indicator
 * @param {any[]} a Player 1 action
 * @param {any[]} b Player 2 action
 */
export function list_nash(ne = [], a = seq(0, ne.length - 1, 1), b = seq(0, ne[0].length - 1, 1)) {
    let na = a.length;
    let nb = b.length;
    let list = [];
    for (let i = 0; i < na; i++) {
        for (let j = 0; j < nb; j++) {
            if (ne[i][j]) list.push([a[i], b[j]]);
        }
    }
    return list;
}

/**
 * Find the best responses for two player game
 * @param {number[][][]|number[][]} x The game
 * @returns {any}
 */
export function best_response(x = [[[0]]]) {
    if (is_a3(x)) {
        let bi = game_to_bi_matrix(x);
        let row_max = mat_max_by_col(bi[0]);
        let col_max = mat_max_by_row(bi[1]);
        return x.map((xi, i) => xi.map((xij, j) => [xij[0] == row_max[j] ? 1 : 0, xij[1] == col_max[i] ? 1 : 0]));
    }
    else {
        let row_max = mat_max_by_col(x);
        let col_min = mat_min_by_row(x);
        return x.map((xi, i) => xi.map((xij, j) => [xij == row_max[j] ? 1 : 0, xij == col_max[i] ? 1 : 0]));
    }
}

/**
 * List actions that are dominated
 * @param {number[][][]} x The game
 * @param {boolean} dom Dominated
 * @returns {number[][]}
 */
export function list_dominated(x = [[[0]]], dom = true) {
    let br = game_to_bi_matrix(best_response(x));
    let nc = x[0].length;
    let nr = x.length;
    let cols = rep(1, nc);
    let rows = rep(1, nr);
    let n = Math.max(nc, nr);
    let change = true;
    let iter = 0;
    let sum = 0;
    while (change && iter < n + 1) {
        change = false;
        for (let i = 0; i < nr; i++) {
            sum = 0;
            for (let j = 0; j < nc; j++) sum += cols[j] ? br[0][i][j] : 0;
            if (sum == 0) {
                change = true;
                cols[i] = 0;
            }
        }
        for (let j = 0; j < nc; j++) {
            sum = 0;
            for (let i = 0; i < nr; i++) sum += rows[i] ? br[1][i][j] : 0;
            if (sum == 0) {
                change = true;
                rows[j] = 0;
            }
        }
        iter++;
    }
    return [which(cols, 1, dom), which(rows, 1, dom)];
}

/**
 * Convert game to its bi matrix for [M1, M2]
 * @param {number[][][]} x The game 
 * @returns {number[][][]}
 */
export function game_to_bi_matrix(x = [[[0]]]) {
    return [x.map(xi => xi.map(xij => xij[0])), x.map(xi => xi.map(xij => xij[1]))];
}

/**
 * Find which elements of x are equal to a
 * @param {any[]} x The array
 * @param {any} a The item
 * @param {boolean} not Not equal
 * @returns {number[]}
 */
export function which(x = [], a = 0, not = false) {
    if (not) return x.map((xi, i) => (xi != a ? i : -1)).filter(i => i != -1);
    else return x.map((xi, i) => (xi == a ? i : -1)).filter(i => i != -1);
}


/**
 * Add a dominated strategy
 * @param {number[][][]} payoff Game in normal form
 * @param {number} dim Player name 0 or 1
 * @param {number} a Range min of payoff 
 * @param {number} b Range max of payoff
 * @returns {any}
 */
export function get_dominated_actions(payoff = [[[0, 0]]], dim = 0, a = 1, b = 5) {
    let n = [payoff.length, payoff[0].length];
    let act = rep(0, n[1 - dim], 2);
    let row = rand_int(0, n[0] - 1);
    let col = rand_int(0, n[1] - 1);
    for (let i = 0; i < n[1 - dim]; i++) {
        let i0 = dim == 0 ? row : i;
        let i1 = dim == 1 ? col : i;
        act[i][dim] = payoff[i0][i1][dim] - rand_int(a, b);
        act[i][1 - dim] = payoff[i0][i1][1 - dim] + rand_sign() * rand_int(a, b);
    }
    return act;
}

/**
 * Rock Paper Scissor type game
 * @param {number} n Number of players
 * @param {number} win Winner's utility
 * @returns {number[][][]}
 */
export function rps_game(n = 3, win = 1) {
    let game = rep(0, n, n, 2);
    for (let i = 0; i < n; i++) {
        game[i][(i + 1) % n] = [-win, win];
        game[i][(i - 1 + n) % n] = [win, -win];
    }
    return game;
}

/**
 * Check if pi[0], pi[1] is the Nash of r[0], r[1]
 * @param {number[][][]} reward game matrix r[0], r[1]
 * @param {number[][]} pi policy 
 * @param {number} n number of iterations 
 * @returns {number[][]}
 */
export function approx_nash(reward = [[[]]], pi = [], n = 1000) {
    let r1 = reward[0];
    let r2 = reward[1];
    let n1 = r1.length;
    let n2 = r1[0].length;
    let p1 = pi[0];
    let p2 = pi[1];
    if (!pi.length) {
        p1 = rep(1 / n1, n1);
        p2 = rep(1 / n2, n2);
    }
    let c1 = rep(0, n1);
    let c2 = rep(0, n2);
    let v1 = rep(0, n1);
    let v2 = rep(0, n2);
    let a1 = 0;
    let a2 = 0;
    for (let i = 0; i < n; i++) {
        v1 = mat_dot_vec_row(r1, p2);
        v2 = mat_dot_vec_col(r2, p1);
        a1 = arg_max(v1, false, true);
        a2 = arg_max(v2, false, true);
        c1[a1]++;
        c2[a2]++;
        p1 = normalize_sum(c1, 1);
        p2 = normalize_sum(c2, 1);
    }
    return [p1, p2];
}

/**
 * Check if pi[0], pi[1] is the Nash of r[0], r[1]
 * @param {number[][][]} reward game matrix r[0], r[1]
 * @param {number[][]} pi policy 
 * @param {number} eps tolerance 
 * @returns {boolean}
 */
export function check_nash(reward = [[[]]], pi = [[]], eps = 0.0001) {
    let r1 = reward[0];
    let r2 = reward[1];
    let p1 = pi[0];
    let p2 = pi[1];
    let v1 = mat_dot_vec_row(r1, p2);
    let v2 = mat_dot_vec_col(r2, p1);
    let m1 = Math.max(...v1);
    let m2 = Math.max(...v2);
    for (let i = 0; i < p1.length; i++) {
        if (v1[i] < m1 - eps && p1[i] > 0) return false;
    }
    for (let i = 0; i < p2.length; i++) {
        if (v2[i] < m2 - eps && p2[i] > 0) return false;
    }
    return true;
}
//#endregion

//#region Mechanism Design
export function ic_set() {
    let set = get_str("@dataset", "");
    let index = get_num("@index", 0);
    let x = [];
    let y = [];
    let w = [];
    //let r0 = [ic_8240, ic_1341, ic_216, ic_4865, ic_5389, ic_7509, ic_8052, ic_9388, ic_120, ic_1436, ic_2604, ic_2720, ic_3957, ic_4144, ic_4204, ic_437, ic_4741, ic_6106, ic_7314, ic_9133, ic_9363, ic_1143, ic_1949, ic_2016, ic_2722, ic_2966, ic_3671, ic_4128, ic_4813, ic_5105, ic_5606, ic_5661, ic_5885, ic_6733, ic_8017, ic_8983];
    let r0 = [];
    let r1 = [];
    let r2 = [];
    if (starts_with(set, "1D")) {
        x = [[-0.53], [-0.51], [-0.51], [-0.51], [-0.49], [-0.49], [-0.49], [1], [1], [1]];
        y = [2, 1, 1, 1, 2, 2, 2, 3, 3, 3];
        w = [50.40985, 25.73034, 63.65515, 21.77434];
    }
    else if (starts_with(set, "Random")) {
        let data = r0[index];
        x = get_col(data, [1, 2]);
        y = get_col(data, 0);
        w = [0, 0, 0, 0, 0, 0];
    }
    else {
        x = [[-0.0100000, 0.3333333],
        [-0.0100000, 0.6666667],
        [-0.0100000, 1.0000000],
        [-0.2836751, -0.1753269],
        [-0.5723503, -0.3419936],
        [-0.8610254, -0.5086603],
        [0.2936751, -0.1580064],
        [0.5823503, -0.3246731],
        [0.8710254, -0.4913397],
        [0.0100000, 0.3333333],
        [0.0100000, 0.6666667],
        [0.0100000, 1.0000000],
        [-0.2936751, -0.1580064],
        [-0.5823503, -0.3246731],
        [-0.8710254, -0.4913397],
        [0.2836751, -0.1753269],
        [0.5723503, -0.3419936],
        [0.8610254, -0.5086603]];
        y = [1, 1, 1, 2, 1, 2, 3, 3, 3, 3, 3, 3, 1, 1, 1, 2, 2, 2];
        w = [104.9925, -181.3391914, -0.6053178, 209.419, 0.3656777, -0.2852057];
    }
    set_str(mat_to_str_line(col_bind(y, x)), "@data");
    set_str(vec_to_str_line(w), "@input");
}

/**
 * 
 * @param {number} i 
 * @param {number} a 
 * @param {number} b 
 * @param {number|number[]} x 
 * @param {number|number[]} y 
 * @returns {number}
 */
export function md_ml_loss(i = 0, a = 0, b = 0, x = 0, y = 0) {
    if (Array.isArray(x)) return x.reduce((s, xk, k) => s + md_ml_loss(i, a, b, xk, y[k]), 0);
    if (i == 0) {
        if (Math.abs(a + b) < 0.001) {
            if (y == 1) return Math.pow(Math.max(x + b, 0), 2);
            else if (y == 3) return Math.pow(Math.max(b - x, 0), 2);
            else return Math.pow(Math.max(Math.abs(x) - b, 0), 2);
        }
        else return 1000;
    }
    else if (i == 1) {
        let l0 = 0;
        if (y == 1) return Math.pow((a - 5) * 0.5 - x, 2) + l0;
        else if (y == 3) return Math.pow((b + 5) * 0.5 - x, 2) + l0;
        else return Math.pow((a + b) * 0.5 - x, 2) + l0;
    }
    else if (i == 2) {
        let sa = 0.25;
        let sb = 0.25;
        let ea = Math.exp(sa * x - sa * a);
        let eb = Math.exp(-sb * x + sb * b);
        let oe = 1 / (ea + eb + 1);
        if (y == 1) return ea * oe;
        else if (y == 3) return eb * oe;
        else return oe;
    }
    return 0;
}

/**
 * Generate data
 * @param {number} i
 * @param {number} j
 * @returns {any}
 */
export function md_ml_data(i = 0, j = 0) {
    let r1 = 1;
    let r2 = 1;
    if (i == 0 && j == 0) return ({ x: [-5, -3, -2, 4, 5], y: [1, 2, 1, 2, 3] });
    else if (i == 0 && j == 1) return ({ x: [-5, -3, -2, 4, 5], y: [1, 2, 3, 2, 3] });
    else if (i == 1 && j == 0) return ({ x: [-4, -3, -2, 3, 3, 3, 4], y: [1, 2, 1, 2, 2, 2, 3] });
    else if (i == 1 && j == 1) return ({ x: [-4, -3, -2, 3, 3, 3, 4], y: [1, 2, 3, 2, 2, 2, 3] });
    else if (i == 2 && j == 0) return ({ x: [-5, ...rep(-3, r1), -2, ...rep(4, r2), 5], y: [1, ...rep(2, r1), 1, ...rep(2, r2), 3] });
    else if (i == 2 && j == 1) return ({ x: [-5, ...rep(-3, r1), -2, ...rep(4, r2), 5], y: [1, ...rep(2, r1), 3, ...rep(2, r2), 3] });
    return {};
}

export function md_ml_min(loss = (a, b) => 0, min = -4, max = 4, d = 1) {
    let m = { a: min, b: min, l: loss(min, min) };
    for (let a = min; a < max + d; a += d) {
        for (let b = a; b < max + d; b += d) {
            let l = loss(a, b);
            if (l < m.l) {
                m.l = l;
                m.a = a;
                m.b = b;
            }
        }
    }
    return m;
}

export function md_ml_1d() {
    let set = 2;
    let loss = 2;
    let dx = 0.01;
    let xy = md_ml_data(set);
    let x = xy.x;
    let y = xy.y;
    let xy1 = md_ml_data(set, 1);
    let x1 = xy1.x;
    let y1 = xy1.y;
    let min = Math.min(...x);
    let max = Math.max(...x);
    console.log(md_ml_loss(loss, -3, 3, x, y));
    console.log(md_ml_loss(loss, -3, 3, x1, y1));
    console.log(md_ml_loss(loss, -2, 2, x1, y1));
    console.log(md_ml_loss(loss, -1, 1, x1, y1));
    console.log(md_ml_loss(loss, -2.5, 4, x1, y1));
    console.log(md_ml_min((a, b) => md_ml_loss(loss, a, b, x, y), min, max, dx));
    console.log(md_ml_min((a, b) => md_ml_loss(loss, a, b, x1, y1), min, max, dx));
}

export function md_ml_test() {
    let set = get_str("@dataset", "");
    if (set != "Data") ic_set();
    let xy_data = get_str("@data", "");
    let w_data = get_str("@input", "");
    if (xy_data) {
        let xy = str_to_mat_line(xy_data);
        let n = xy.length;
        let m = xy[0].length - 1;
        let y_first = true;
        let x = get_col(xy, y_first ? seq(1, m, 1) : seq(0, m - 1, 1));
        let y = get_col(xy, y_first ? 0 : m).map(yi => yi - 1);
        let w0 = str_to_vec(w_data);
        let train = train_soft_max;
        let prob = prob_classify_soft_max;
        let max_it = get_num("@max_it", 100);
        let eps = get_num("@eps", 0.0001);
        let ic = check_incentive_xy(x, y, train, prob, { w0: w0, max_it: max_it, eps: eps });
        let lie = ic.list.length ? ic.list[0].i : -1;
        let shapes = rep("cir", n);
        let yp = clone(y);
        if (lie >= 0) {
            shapes[lie] = "rect";
            yp[lie] = ic.list[0].jt;
        }
        let dn = get_num("@grid", 100);
        let bounds = to_bound(ext_by_col(x, 0), ext_by_col(x, 1));
        let grid = double_seq(bounds.min_x, bounds.max_x, 0, dn, bounds.min_y, bounds.max_y, 0, dn);
        let plot = (dn <= 0 ? [] : mat_to_grid(classify_mat(grid, ic.model, prob))); //, bounds, "", [], ["red", "green", "blue"]));
        let highlight = (dn <= 0 ? [] : mat_to_grid(classify_mat(grid, (lie >= 0 ? ic.list[0].model : ic.model), prob))); //, bounds, "", [], ["red", "green", "blue"]));
        let plot_data = mat_to_points(x, y); //, "", [], ["red", "green", "blue"], "circ", 0.08, "black");
        let highlight_data = mat_to_points(x, yp); //, "", [], ["red", "green", "blue"], shapes, 0.08, "black");
        plot.push(...plot_data);
        highlight.push(...highlight_data);
        scale_to_canvas(plot, "@plot_old", 5);
        scale_to_canvas(highlight, "@plot_new", 5);
        two_paint("plot_old", plot);
        two_paint("plot_new", highlight);
        set_str(ic.text.join("\n"), "@output");
        set_str(ic.detail + "\n" + (lie >= 0 ? ic.list[0].detail : ""), "@details");
    }
}

export function check_equal_page(a = "", b = "", out = "", ta = "Correct!", tb = "Incorrect.") {
    let sa = get_str(a);
    let sb = get_str(b);
    set_str(sa.trim() == sb.trim() ? ta : tb, out);
}

export function check_choice_page(a = "", b = "", from = "", tto = "", out = "", ta = "Correct!", tb = "Incorrect.") {
    let correct = true;
    let fr = get_num(from);
    let tt = get_num(tto);
    let sa = "";
    let sb = "";
    for (let i = fr; i <= tt; i++) {
        sa = get_str(a.replace("?", "" + i));
        sb = get_str(b.replace("?", "" + i));
        correct = correct && (sa == sb);
    }
    set_str(correct ? ta : tb, out);
}

/**
 * Check whether the dataset is incentive compatible
 * @param {number[][]} x X 
 * @param {number[]} y Y 
 * @param {function} train Training method 
 * @param {function} prob_classify Classification method 
 * @param {object} param Parameters for training 
 * @returns {object}
 */
export function check_incentive_xy(x = [[]], y = [], train = train_soft_max, prob_classify = prob_classify_soft_max, param = { w0: [] }) {
    let model0 = train(x, y, param);
    let prob0 = classify_vec(x, model0, prob_classify);
    let k = Math.max(...y) + 1;
    let n = x.length;
    let list = [];
    let text = [];
    let detail0 = "Model0: #iterations: " + model0.sol.it + ", likelihood: " + model0.sol.f + ", gradient: " + model0.sol.df;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < k; j++) {
            let y0 = y[i];
            if (y0 != j) {
                y[i] = j;
                let model1 = train(x, y, param);
                let prob1 = prob_classify(x[i], model1);
                if (prob1[y0] > prob0[i][y0] + 0.0001) {
                    text.push(" * " + i + " " + j + " --> " + vec_to_str_line(prob0[i], 4) + " ~~~ " + vec_to_str_line(prob1, 4));
                    let detail1 = "Model1: #iterations: " + model1.sol.it + ", likelihood: " + model1.sol.f + ", gradient: " + model1.sol.df;
                    list.push({ model: model1, i: i, j: y0, jt: j, detail: detail1 });
                }
                else text.push(i + " " + j + " --> " + vec_to_str_line(prob0[i], 4) + " ~~~ " + vec_to_str_line(prob1, 4));
                y[i] = y0;
            }
        }
    }
    return { model: model0, list: list, text: text, detail: detail0 };
}
//#endregion

//#region Bandit
export function bandit_config_page() {
    let method = get_str("method", "", true);
    console.log(method);
    if (method == "EXP3P") set_str(["N", "1"], ["pn1", "p1"]);
}

export function explore_first(r = [], a = [], c = [], x = [], param = {}) {
    let n = param.n || Math.ceil(param.t ? Math.pow(param.t, 2 / 3) * Math.pow(Math.log(param.t), 1 / 3) : 1);
    let k = Math.min(c.length, x.length);
    let t = Math.min(r.length, a.length);
    if (t < n * k) return t % k;
    else if (t == n * k) param.best = arg_max(x);
    return param.best;
}

export function epsilon_greedy(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let k = Math.min(c.length, x.length);
    let eps = (param.eps || 1) * Math.pow(t, -1 / 3) * Math.pow(k * Math.log(t), 1 / 3);
    if (Math.random() < eps) return rand_int(0, k - 1);
    else return arg_max(x);
}

export function successive_elimination(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let n = param.t || t;
    if (param.active && param.active.length) return param.active.shift();
    else {
        let u = c.map(ci => Math.sqrt(2 * Math.log(n) / ci));
        let ucb = x.map((xi, i) => xi + u[i]);
        let lcb = x.map((xi, i) => xi - u[i]);
        let mcb = Math.max(...lcb);
        let active = [];
        for (let i = 0; i < u.length; i++) {
            if (ucb[i] < mcb) active.push(i);
        }
        param.active = active;
    }
}

/**
 * Fictitious play algorithm next action
 * @param {number[][]} g The game
 * @param {number[]} c Counts of the other player
 * @returns number
 */
export function fictitious_play(g = [[]], c = []) {
    return arg_max(dot(g, c), false, true);
}

/**
 * Best response dynamics next action
 * @param {number[][]} g The game
 * @param {number[]} a Previous actions of the other player
 * @returns number
 */
export function best_response_dynamics(g = [[]], a = []) {
    return arg_max(get_col(g, a[a.length - 1]), false, true);
}

export function ucb1(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let n = param.t || t;
    let del = param.del || param.delta || 1 / n;
    let u = c.map(ci => ci == 0 ? Number.MAX_VALUE : Math.sqrt(2 * Math.log(1 / del) / ci));
    let ucb = x.map((xi, i) => xi + u[i]);
    return arg_max(ucb, false, true);
}

export function exp3(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let k = Math.min(c.length, x.length);
    let n = param.t || t;
    let loss = param.loss || rep(0, k);
    let prob = param.prob || rep(1 / k, k);
    if (loss.length != k) loss = rep(0, k);
    if (prob.length != k) prob = rep(1 / k, k);
    if (t > 0) {
        let eta = param.eta || Math.sqrt(2 * Math.log(k) / (n * k));
        let gam = param.gam || 0;
        for (let i = 0; i < loss.length; i++) {
            if (i == a[t - 1]) loss[i] += 1 + r[t - 1] / (prob[i] + gam);
            else loss[i] += 1;
        }
        prob = soft_max(loss.map(li => eta * li));
    }
    param.t = t;
    param.loss = loss;
    param.prob = prob;
    return rand_dist(prob);
}

export function exp3p(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let k = Math.min(c.length, x.length);
    let n = param.t || t;
    let loss = param.loss || rep(0, k);
    let prob = param.prob || rep(1 / k, k);
    if (t > 0) {
        let beta = param.beta || Math.sqrt(Math.log(k) / (n * k));
        let eta = param.eta || 0.95 * Math.sqrt(Math.log(k) / (n * k));
        let gamma = param.gamma || 1.05 * Math.sqrt(k * Math.log(k) / n);
        let update = loss.map((li, i) => li + ((i == a[t - 1] ? r[t - 1] : 0) + beta) / prob[i]);
        let exp = update.map(ui => Math.exp(-eta * ui));
        let se = vec_sum(exp);
        prob = exp.map(ei => (1 - gamma) * ei / se + gamma / k);
    }
    return rand_dist(prob);
}

export function bayesian_beta_bernoulli(r = [], a = [], c = [], x = [], param = {}) {
    let t = Math.min(r.length, a.length);
    let a0 = param.a0 || 1;
    let b0 = param.b0 || 1;
    let at = c.map((ci, i) => a0 + ci * x[i]);
    let bt = b0 + t;
    let sample = at.map(ai => rand_beta(ai, bt));
    return arg_max(sample);
}

export function bandit_page() {
    set_str("100", "t1");
    set_str("0,1,-1\n-1,0,1\n1,-1,0", "mu");
    let t0 = get_num("t0", 1, false, true);
    let t1 = get_num("t1", 1, false, true);
    let n = get_num("n", 1, false, true);
    let mu_text = get_str("mu", "", true).trim();
    let mu;
    let game;
    if (mu_text.includes("\n")) game = zero_sum_to_game(str_to_mat_line(mu_text));
    else mu = str_to_vec(mu_text);
    let reward = [];
    let rt = [];
    let dt = Math.ceil((t1 - t0 + 1) / 10);
    let distr = (mu => mu);
    let method = get_str("method", "", true);
    let algo = exp3p;
    //if (method == "Explore-first") algo = explore_first;
    //else if (method == "Epsilon-greedy") algo = epsilon_greedy;
    let param = {};
    let sampled = [];
    let regret = [];
    let gt = [];
    let rounds = [];
    let nt = [];
    let band;
    for (let t = t0; t <= t1; t += dt) {
        rt = [];
        gt = [];
        nt = [];
        for (let i = 0; i < n; i++) {
            if (mu) {
                band = bandit(t, mu, distr, algo, param);
                rt.push(band.total_reward);
                gt.push(band.total_regret);
                nt.push(band.total_count);
            }
            if (game) {
                band = bandit_game(t, [game.length, game[0].length], game, distr, algo, param);
                rt.push(band.total_reward[0]);
                gt.push(band.total_regret[0]);
                nt.push(band.total_count[0]);
            }
        }
        sampled.push(t - 1);
        reward.push(mean(rt));
        regret.push(mean(gt));
        rounds.push(mean(nt));
    }
    set_str(dict_to_str_line(sampled, regret), "regret");
    set_str(round(mean(regret), 4), "er");
    set_str(round(variance(regret), 4), "vr");
    console.log(rounds, regret);
    let round_lines = mat_to_line_plot(sampled, [rounds, rounds.map((ri, i) => sampled[i] - ri)], { names: ["Number of Non-optimal Rounds", "T", "Count"], col: ["blue", "red"] });
    scale_to_canvas(round_lines, "plot_round");
    set_state("viz", "plot_round");
    two_paint("plot_round", round_lines);
    let regret_lines = mat_to_line_plot(sampled, regret, { names: ["Total Regret", "T", "Regret"] });
    scale_to_canvas(regret_lines, "plot_regret");
    set_state("viz", "plot_regret");
    two_paint("plot_regret", regret_lines);
}

/**
 * Bandit algorithm
 * @param {number} t Number of periods 
 * @param {number[]} mu Means
 * @param {function} distr Generate a random number
 * @param {function} algo Learning algorithm
 * @param {object} param Parameters
 * @returns 
 */
export function bandit(t = 100, mu = [0, 1], distr = (mu) => mu, algo = (reward, action, count, hat, aux) => 0, param = {}) {
    let reward = [];
    let action = [];
    let k = mu.length;
    let total = rep(0, k);
    let count = rep(0, k);
    let hat = rep(0, k);
    let rt = 0;
    let at = 0;
    param.t = t;
    param.mu = mu;
    for (let i = 1; i <= t; i++) {
        at = algo(reward, action, count, hat, param);
        rt = distr(mu[at]);
        total[at] += rt;
        count[at]++;
        hat[at] = total[at] / count[at];
        reward.push(rt);
        action.push(at);
    }
    let sum = vec_sum(reward);
    let best = arg_max(mu);
    let correct = action.reduce((s, ai) => s + (ai == best ? 1 : 0), 0);
    return ({ reward: reward, action: action, total_count: correct, total_reward: sum, total_regret: sum - Math.max(...mu) * t });
}

/**
 * Bandit algorithm for games
 * @param {number} t Number of periods 
 * @param {number[]} na Number of actions
 * @param {function|number[][][]} mu Means
 * @param {function} distr Generate a random number
 * @param {function|function[]} algo Learning algorithm
 * @param {object} param Parameters
 * @returns 
 */
export function bandit_game(t = 100, na = [1, 1], mu = [[[0, 0]]], distr = (mu => mu), algo = [((reward, action, count, hat, aux) => 0)], param = {}) {
    let n = na.length;
    let reward = rep(0, n, n);
    let action = rep(0, n, n);
    let k = na;
    if (is_mat(mu)) k = [mu.length, mu[0].length];
    let total = rep(0, n, k);
    let count = rep(0, n, k);
    let hat = rep(0, n, k);
    let rt = rep(0, n);
    let at = rep(0, n);
    param.t = t;
    param.mu = mu;
    for (let i = 1; i <= t; i++) {
        for (let j = 0; j < n; j++) {
            if (is_vec(algo)) at[j] = algo[j](reward[j], action[j], count[j], hat[j], param);
            else at[j] = algo(reward[j], action[j], count[j], hat[j], param);
        }
        rt = is_mat(mu) ? mu[at[0]][at[1]] : mu(at);
        rt = rt.map(distr);
        for (let j = 0; j < n; j++) {
            total[j][at[j]] += rt[j];
            count[j][at[j]]++;
            hat[j][at[j]] = total[j][at[j]] / count[j][at[j]];
            reward[j].push(rt[j]);
            action[j].push(at[j]);
        }
    }
    let sum = reward.map(vec_sum);
    let best = br_max(na, mu, action);
    let correct = action.map((ai, i) => ai.reduce((s, aij) => s + (aij == best.action[i] ? 1 : 0), 0));
    let regret = sum.map((si, i) => si - best.value[i]);
    return ({ reward: reward, action: action, total_count: correct, total_reward: sum, total_regret: regret });
}

/**
 * Redesign the game so that target is DSE
 * @param {number[]} action Current action profile
 * @param {number[]} target Target action profile
 * @param {number[]} opt Target action payoff
 * @param {number} t Number of periods 
 * @param {number} l Lower bound
 * @param {number} u Upper bound
 * @param {number} alpha alpha
 * @param {number} epsilon epsilon
 * @returns {number[]}
 */
export function redesign(action = [0, 0], target = [0, 0], opt = [0, 0], t = 1, l = -1, u = 1, alpha = 0.5, epsilon = 0.25) {
    let rho = Math.min(...opt.map(oi => Math.min(Math.abs(oi - l), Math.abs(oi - u))));
    if (rho > 0) {
        let da = count_equal(action, target);
        let m = action.length;
        return opt.map((oi, i) => (action[i] == target[i] ? oi - (1 - da / m) * rho : oi + da / m * rho));
    }
    else {
        let mid = (l + u) * 0.5;
        let wt = Math.pow(t, alpha + epsilon - 1);
        return opt.map(oi => wt * mid + (1 - wt) * oi);
    }
}

/**
 * Bandit algorithm for games
 * @param {number[]} na Number of actions
 * @param {function|number[][][]} mu Means
 * @param {number[][]} action Actions
 * @returns {any}
 */
export function br_max(na = [1, 1], mu = [[[0, 0]]], action = [[0, 0]]) {
    let opt = rep(0, na.length);
    let act = rep(0, na.length);
    let total = [];
    let sum = 0;
    let at;
    for (let i = 0; i < na.length; i++) {
        total = [];
        for (let j = 0; j < na[i]; j++) {
            sum = 0;
            for (let t = 0; t < action[i].length; t++) {
                at = get_col(action, t);
                at[i] = j;
                sum += is_mat(mu) ? mu[at[0]][at[1]][i] : mu(at)[i];
            }
            total.push(sum);
        }
        act[i] = arg_max(total);
        opt[i] = total[act[i]];
    }
    return { action: act, value: opt };
}
//#endregion

//#region Auto Grading
export function load_and_grade(file = "@loading", scheme = _ => "") {
    scheme();
    load_ans_page(file);
    return grade();
}

/**
 * Get the student's id
 * @returns {any}
 */
export function get_id() {
    return get_global("id", "main");
}

/**
 * Set the student's id
 * @param {string} x The id
 * @returns {any}
 */
export function set_id(x = "rand") {
    let y = String(x).trim().toLowerCase().split(";")[0];
    set_global("id", "main", y);
}

/**
 * Set up the questions
 * @param {function} q The list of functions
 * @returns {any}
 */
export function set_questions(q) {
    let questions = function (gen = false) {
        let id = get_id();
        if (id == "") id = "rand";
        if (q) q(gen, id);
        MathJax.typeset();
    };
    set_func("questions", questions);
    if (get_str("@id").trim() != "") gen_questions();
    else reorder_questions();
    let store = get_str("@store", "");
    if (store != "") {
        let list = get_str("@questions", "1,2,3,4,5,6,7,8,9,10").split(",");
        let perm = store.split(";");
        for (let p of perm) {
            let item = p.split(":");
            let index = list.indexOf(item[0]);
            list[index] = item[1];
        }
        set_global("id", "store", list);
    }
}

/**
 * Reorders the questions
 * @returns {any}
 */
export function reorder_questions() {
    let id = get_id();
    let order = get_global("id", "order");
    if (!order) order = get_str("@questions", "1,2,3,4,5,6,7,8,9,10").split(",");
    for (let i in order) {
        let div = get_elem("q" + order[i]);
        let span = get_elem("p" + (Number(i) + 1));
        if (div) div.style.display = (id ? "block" : "none");
        if (div && span) span.insertBefore(div, null);
    }
}

export function gen_questions_page(field = "") {
    let id = get_str(field).trim();
    if (id != "") set_str(id, "@id");
    gen_questions();
}

/**
 * Call the questions function
 * @returns {any}
 */
export function gen_questions() {
    let id = get_str("@id").trim();
    set_id(id);
    if (id != "") {
        set_str("ID: " + id, "id_warning");
        let order = get_str("@questions", "1,2,3,4,5,6,7,8,9,10").split(",");
        if (id == "test") {
            let points = order.map(li => get_total(li));
            console.log(vec_to_str(points));
        }
        let random = get_num("@rand", 0);
        if (random > 0 && id != "test") {
            rand_seed(id);
            order = shuffle(order, order.length - random - 1);
        }
        set_global("id", "order", order);
        reorder_questions();
        let questions = get_func("questions");
        let message = "<font color=\"red\"> Error: the questions cannot be generated correctly.";
        message += "Try (1) refresh the page, (2) clear the browser cache, Ctrl+F5 or Ctrl+Shift+R or Shift+Command+R, (3) switch to incognito/private browsing mode, (4) switch to another browser, (5) use a different ID.";
        message += "If none of these work, please post a private message on Piazza with your ID. </font>";
        if (questions) {
            try {
                questions(true);
            }
            catch (error) {
                console.log(error);
                set_str(message, "id_warning");
            }
        }
        else set_str(message, "id_warning");
    }
}

/**
 * Set the blanks for the questions
 * @param {string[][]|string[]|string} id The field id = id_name
 * @param {(string|number)[][]|(string|number)[]|string|number} s The string to set
 * @param {string} post The field postfix
 * @returns {any}
 */
export function set_blank(post = "name", id = [""], s = [""], n = -1) {
    if (is_mat(id)) set_blank(post, flatten(id), is_mat(s) ? flatten(s) : s);
    else {
        let ids, str;
        if (is_vec(id)) ids = id.map(i => "@" + String(i) + "_" + String(post));
        else ids = ["@" + String(id) + "_" + String(post)];
        if (is_vec(s)) {
            str = s.map(String);
            for (let i = 0; i < s.length; i++) {
                let si = s[i];
                if (is_mat(si)) {
                    if (typeof si[0][0] == "number") str[i] = "$ " + mat_to_str(si, n);
                    else str[i] = mat_to_str(si);
                }
                else if (is_vec(si)) {
                    if (typeof si[0] == "number") str[i] = "$ " + vec_to_str(si, n);
                    else str[i] = vec_to_str(si);
                }
                else if (typeof si == "number") str[i] = "$ " + (n < 0 ? si : round(si, n));
                else str[i] = String(si);
            }
        }
        else str = [(typeof s == "number" ? "$ " : "") + String(s)];
        set_str(str, ids);
    }
}

/**
 * Set the choices for the questions
 * @param {(string|number)[]} list The choices to set
 * @param {string} post The field postfix
 * @returns {any}
 */
export function set_choices(post = "name", list = [""]) {
    let id = list.map((v, i) => "choice" + (i + 1));
    set_blank(post, id, list);
}

/**
 * Get the answer of the question
 * @param {string|number} ans The answer
 * @param {string} name Name of the question
 * @returns {any}
 */
export function set_ans(ans = "", name = "") {
    set_str(String(ans), "@answer" + "_" + name);
}

/**
 * Sync the slider values
 * @param {string} name Name of the question
 * @param {string} max Number of sliders
 */
export function sync_slider_ans(name = "", max = "1") {
    let n = get_num(max, 1);
    if (n <= 1) sync_slider("@answer_" + name, "@value_" + name, "@update_" + name, "1");
    else sync_slider(str_seq(1, n, 1, "@answer", "_" + name), str_seq(1, n, 1, "@value", "_" + name), "@update_" + name, "1", "@answer_" + name);
}

/**
 * Get the answer of the question
 * @param {string} name Name of the question
 * @returns {string}
 */
export function get_ans(name = "", id = 0) {
    return get_str("@answer" + (id <= 0 ? "" : id) + "_" + name, "").trim();
}

/**
 * Get the answer of the question
 * @param {string} name Name of the question
 * @returns {number[]}
 */
export function get_ans_vec(name = "", id = 0) {
    let str = get_str("@answer" + (id <= 0 ? "" : id) + "_" + name, "").trim();
    return str_to_str_vec(str, ",", "[", "]").map(i => Number(math_eval(i)));
}

/**
 * Get the answer of the question
 * @param {string} name Name of the question
 * @returns {number[][]}
 */
export function get_ans_mat(name = "", id = 0) {
    let str = get_str("@answer" + (id <= 0 ? "" : id) + "_" + name, "").trim();
    return str_to_str_mat(str, "\n", ",", "[", "]", "[", "]").map(i => i.map(j => Number(math_eval(j))));
}

/**
 * Get the answer as a graph (matrix) of the question
 * @param {string} name Name of the question
 * @param {boolean} selected Only output selected nodes
 * @returns {number[][]}
 */
export function get_ans_graph(name = "", selected = false) {
    let obj = get_canvas_objects("canvas_" + name);
    return get_graph_from_objects(obj, selected);
}

/**
 * Get the answer as a list of selected objects names of the question
 * @param {string} name Name of the question
 * @returns {string[]}
 */
export function get_ans_selected(name = "") {
    let obj = get_canvas_objects("canvas_" + name);
    return get_selected_from_objects(obj);
}

/**
 * Get the answer as a list of selected objects names of the question
 * @param {string} name Name of the question
 * @returns {number[][]}
 */
export function get_ans_grid(name = "") {
    let obj = get_canvas_objects("canvas_" + name);
    let grid = obj.find(o => o.type == "grid");
    return grid.mat;
}

/**
 * Get the total points of the question
 * @param {string} name Name of the question
 * @returns {number}
 */
export function get_total(name = "") {
    return get_num("@total_" + name, 0);
}

/**
 * Get the grade of the question
 * @param {string} name Name of the question
 * @returns {number}
 */
export function get_grade(name = "") {
    return get_num(get_global("grade", name), 0);
}

/**
 * Get the comment of the question
 * @param {string} name Name of the question
 * @returns {any}
 */
export function get_comment(name = "") {
    return get_str(get_global("comment", name, ""), "");
}

/**
 * Set the grade and comment of the question
 * @param {string} name Name of the question
 * @param {number} grades Partial grade to the question
 * @param {string} comment Partial comment for the question
 * @returns {any}
 */
export function set_grade(name = "", grades = 0, comment = "", clear = false) {
    if (clear) {
        set_global("grade", name, grades);
        set_global("comment", name, comment);
    }
    else {
        let g = get_grade(name) || 0;
        set_global("grade", name, g + grades);
        let c = get_comment(name) || "";
        set_global("comment", name, c + ((c != "" && String(comment).trim() != "") ? " " : "") + (c.includes(comment) ? "" : comment));
    }
}

/**
 * Check if an answer is correct
 * @param {number} ans The answer string
 * @param {number|number[]} solution The solution
 * @param {string} name The name of question
 * @param {number} total The total
 * @param {string} comment The comment
 * @returns {any}
 */
export function check_answer(ans = 0, solution = 0, name = "", total = 0, comment = "", round = -1) {
    let close = false;
    if (is_vec(solution)) close = solution.reduce((c, s) => c || close_to_ans(ans, s, round), false);
    else close = close_to_ans(ans, solution, round);
    if (close) set_grade(name, total, comment.trim().startsWith("\\\\") ? comment : "");
    else set_grade(name, 0, comment);
}

/**
 * Grade a single question
 * @param {string} name The question name
 * @param {number|number[]} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comment The comment if incorrect
 * @returns {any}
 */
export function grade_scalar(name = "", solution = 0, grades = -1, comment = "", round = -1) {
    let text = get_ans(name);
    let ans = get_num(text, Number.NaN, true, false);
    let gs = fix_grade(grades, name);
    let cms = comment; // || "The answer should be " + (is_vec(solution) ? solution[0] : solution) + ".";
    if (text.trim() == "") check_answer(0, 1, name, gs[0], "Empty.");
    else if (isNaN(ans)) check_answer(0, 1, name, gs[0], "The expression [" + text + "] cannot be evaluated.");
    else check_answer(ans, solution, name, gs[0], cms, round);
}

/**
 * Give zero (or one)
 * @param {string} name The question name
 * @param {number|number[]} solution The numerical solution (0 or 1)
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_binary(name = "", solution = 0, grades = -1, comments = "") {
    let cms = comments; // || "Your answer does not satisfy the condition.";
    if (is_vec(solution)) {
        if (solution.length == 2) grade_vector(name, rep(Number.NaN, solution[1]), grades, cms);
        else if (solution.length == 3) grade_matrix(name, rep(Number.NaN, solution[1], solution[2]), grades, cms);
        else grade_binary(name, solution[0], grades, cms);
    }
    else {
        let gs = fix_grade(grades, name);
        let text = get_ans(name) || get_ans(name, 1);
        if (text.trim() == "") check_answer(0, 1, name, gs[0], "Empty.");
        else check_answer(1, solution, name, gs[0], cms);
    }
}

/**
 * Grade a single question
 * @param {string} name The question name
 * @param {string|string[]} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comment The comment if incorrect
 * @returns {any}
 */
export function grade_string(name = "", solution = "", grades = -1, comment = "") {
    if (is_vec(solution)) {
        let ans = [];
        if (get_elem("answer_" + name) && !get_elem("answer1_" + name)) ans = get_ans(name).split(",");
        else {
            for (let i = 0; i < solution.length; i++) ans.push(get_ans(name, i + 1));
        }
        let pt = rep(0, solution.length);
        for (let i = 0; i < ans.length; i++) {
            if ((solution[i] == "" && ans[i] != "") || solution[i].toLocaleLowerCase() == ans[i].toLocaleLowerCase()) pt[i] = 1;
        }
        let gs = fix_grade(grades, name, solution.length);
        for (let i = 0; i < solution.length; i++) check_answer(pt[i], 1, name, gs[i], comment);
        set_ans(ans.join(";;"), name);
    }
    else {
        let ans = get_str(name, "", true);
        let gs = fix_grade(grades, name);
        check_answer(((solution != "" && ans.toLowerCase() != solution.toLowerCase()) || ans == "") ? 0 : 1, 1, name, gs[0], comment);
    }
}

/**
 * Grade a multiple choice question
 * @param {string} name The question name
 * @param {boolean[]} solutions The boolean solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_choices(name = "", solutions = [false], grades = -1, comments = "") {
    if (get_elem("answer_" + name) && !get_elem("answer1_" + name)) {
        let indices = [];
        let check = 0;
        for (let i in solutions) {
            if (solutions[i]) {
                indices.push(Number(i) + 1);
                check++;
            }
        }
        if (check == 0) indices.push(solutions.length + 1);
        let text = get_ans(name);
        if (text.trim() == "") grade_binary(name, 0);
        else grade_vector(name, indices, grades, comments, false, 0, true);
    }
    else {
        let gs = fix_grade(grades, name);
        let any = solutions.reduce((s, i) => s || i, false);
        let cur = solutions.reduce((t, s, i) => (String(s) == get_ans(name, (i + 1))) ? t : t + 1, 0);
        let ans = get_ans(name, solutions.length + 1);
        let cms = comments; //|| solutions.map(s => s ? "T" : "F").join(", ");
        if ((!any && ans != "true") || (any && ans == "true")) cur++;
        if (cur == 0) check_answer(cur, 0, name, gs[0], cms);
        else check_answer(cur, 0, name, gs[0], "Some choices are incorrect." + (cms.trim() == "" ? "" : " ") + cms.trim());
    }
}

/**
 * Grade a vector answer question
 * @param {string} name The question name
 * @param {number[]} solution The numerical solution
 * @param {number[]|number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @param {boolean} force Force the total grades
 * @returns {any}
 */
export function grade_vector(name = "", solution = [], grades = [], comments = "", force = false, round = -1, perm = false) {
    let ans = str_to_str_vec(get_ans(name), ",", "", "");
    if (ans.length != solution.length) grade_binary(name, 0, -1, perm ? "" : incorrect_size_message(n_row(ans), solution.length));
    else {
        let gs = fix_grade(grades, name, solution.length);
        if (force) gs = rep(1, solution.length);
        let sp = perm ? sort(solution) : solution;
        let ap = ans.map(si => get_num(si, Number.NaN, true));
        ap = perm ? sort(ap) : ap;
        let cms = comments; //|| "The answer should be " + vec_to_str(solution) + ".";
        for (let s in sp) {
            let text = get_i(ans, s, "-");
            let si = get_num(text, Number.NaN, true);
            if (text.trim() == "") check_answer(0, 1, name, gs[s], "The expression for element " + (Number(s) + 1) + " is missing.");
            else if (isNaN(si)) check_answer(0, 1, name, gs[s], "The expression for element " + (Number(s) + 1) + " [" + text + "] cannot be evaluated.");
            else check_answer(ap[s], sp[s], name, gs[s], cms, round);
        }
    }
}

/**
 * Grade a vector answer question
 * @param {string} name The question name
 * @param {number[]} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_vector_as_scalar(name = "", solution = [], grades = -1, comments = "") {
    grade_vector(name, solution, [grades], comments, true);
    if (get_grade(name) < solution.length) set_grade(name, 0, get_comment(name), true);
    else set_grade(name, get_total(name), get_comment(name), true);
}

/**
 * Grade a matrix answer question
 * @param {string} name The question name
 * @param {number[][]} solution The numerical solution
 * @param {number|number[]} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_matrix(name = "", solution = [[]], grades = [], comments = "", force = false) {
    let ans = str_to_str_mat(get_ans(name), "\n", ",", "", "", "", "");
    if (ans.length != solution.length) grade_binary(name, 0, -1, incorrect_size_message(n_row(ans), solution.length, n_col(ans), solution[0].length));
    else {
        let check = ans.reduce((s, ai, i) => s && ai.length == solution[i].length, true);
        if (!check) grade_binary(name, 0, -1, incorrect_size_message(n_row(ans), solution.length, n_col(ans), solution[0].length));
        else {
            let cols = n_elem(solution);
            let gs = fix_grade(grades, name, cols);
            if (force) gs = rep(1, cols);
            let cu = 0;
            let cms = comments; //|| "The answer should be " + mat_to_str(solution) + ".";
            for (let i in solution) {
                for (let j in solution[i]) {
                    let text = get_ij(ans, i, j, "-");
                    let sij = get_num(text, Number.NaN, true);
                    if (text.trim() == "") check_answer(0, 1, name, gs[cu], "The expression for row " + (Number(i) + 1) + " column " + (Number(j) + 1) + " is missing.");
                    else if (isNaN(sij)) check_answer(0, 1, name, gs[cu], "The expression for row " + (Number(i) + 1) + " column " + (Number(j) + 1) + " [" + text + "] entered cannot be evaluated.");
                    else check_answer(sij, solution[i][j], name, gs[cu], cms);
                    cu++;
                }
            }
        }
    }
}

/**
 * Grade a matrix answer question
 * @param {string} name The question name
 * @param {number[][]} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_matrix_as_scalar(name = "", solution = [[]], grades = -1, comments = "") {
    grade_matrix(name, solution, [grades], comments, true);
    if (get_grade(name) < n_elem(solution)) set_grade(name, 0, get_comment(name), true);
    else set_grade(name, get_total(name), get_comment(name), true);
}

/**
 * Grade a matlab matrix answer question
 * @param {string} name The question name
 * @param {number[][]} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comments The comment if incorrect
 * @returns {any}
 */
export function grade_matlab(name = "", solution = [[]], grades = 0, comments = "") {
    let mat = get_matlab(name);
    let c = get_matlab_const(name);
    if (c != 1) {
        mat = mat_mul(mat, 1 / c);
        solution = mat_mul(solution, 1 / c);
    }
    set_ans(mat_to_str_line(mat), name);
    grade_matrix_as_scalar(name, solution, grades, comments);
    set_ans(1, name);
}

export function get_matlab_const(name = "") {
    let dot = "*";
    let s = get_str("@output_" + name);
    let ind = s.indexOf(dot);
    if (ind >= 0) {
        let line = s.lastIndexOf("\n", ind);
        return get_num(s.substring(line, ind), 1, false);
    }
    else return 1;
}

export function get_matlab(name = "") {
    return matlab_to_mat(get_str("@output_" + name));
}

export function incorrect_size_message(n = 0, nc = 0, m = -1, mc = -1, larger = false) {
    if (mc == -1) return "Incorrect vector length: the vector should have length " + (larger ? "larger than " : "") + nc + ", the vector you entered has length " + n + ".";
    else return "Incorrect matrix size: the matrix should be " + (larger ? "larger than " : "") + nc + " x " + mc + ", the matrix you entered has size " + n + " x " + m + ".";
}

export function consistency_check_message(y, yc, nd = 4, out = 3, name = ["activations", "weights"], count = -1) {
    if (y.length != yc.length) return incorrect_size_message(y.length, yc.length);
    else {
        let acc = count;
        if (count < 0) acc = count_equal(y, yc, nd);
        let cur = 0;
        let txt = "Only " + Math.floor(acc / Math.max(n_elem(y), n_elem(yc)) * 100) + "% of the " + get_i(name, 0, "activations") + " are consistent with the " + get_i(name, 1, "weights") + " from the previous questions.";
        for (let i = 0; i < y.length; i++) {
            if (yc[i].length && (y[i].length != yc[i].length || !vec_close(y[i], yc[i], nd))) {
                txt += (cur == 0 ? " For example, " : ", ") + get_i(name, 0, "activations") + " at index " + i + " is " + vec_to_str(y[i], nd + 2, ", ") + " but should be " + vec_to_str(yc[i], nd + 2, ", ");
                cur++;
                if (cur > out) return txt += "...";
            }
            else if (!yc[i].length && !close_to(y[i], yc[i], nd)) {
                txt += (cur == 0 ? " For example, " : ", ") + get_i(name, 0, "activations") + " at index " + i + " is " + round(y[i], nd + 2) + " but should be " + round(yc[i], nd + 2);
                cur++;
                if (cur > out) return txt += "...";
            }
        }
        return txt + ".";
    }
}

/**
 * Grade an expression answer question
 * @param {string} name The question name
 * @param {function} solution The numerical solution
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comment The comment if incorrect
 * @returns {any}
 */
export function grade_expr(name = "", solution = (y => y), x = "x", range = [-2, -1, 0, 0.1, 0.2, 0.4, 1, 2, 4], grades = -1, comment = "") {
    let ans = get_ans(name);
    let gs = fix_grade(grades, name);
    let correct = 0;
    for (let i in range) {
        if (close_to(Number(math_eval_at(ans, x, range[i])), solution(range[i]), 4)) correct++;
    }
    if (correct == range.length) check_answer(1, 1, name, gs[0], comment);
    else check_answer(1, 0, name, gs[0], comment);
}

/**
 * Compare if two canvas pixels are identical
 * @param {string} name The question name
 * @param {string} ans The student answer canvas
 * @param {string} sol The solution canvas
 * @param {number} grades The grade if correct, -1 will search total field
 * @param {string} comment The comment if incorrect
 * @returns {any}
 */
export function grade_canvas(name = "", ans = "", sol = "", prec = 0.01, grades = -1, comment = "") {
    let gs = fix_grade(grades, name);
    let inc = 0;
    let total = 0;

    if (inc < prec * total) check_answer(1, 1, name, gs[0], comment);
    else check_answer(1, 0, name, gs[0], comment);
}

export function check_ans_col(col = [], pre = "@answer", post = "_", start = 1, perm = seq(0, col.length - 1, 1)) {
    for (let i = 0; i < col.length; i++) {
        if (get_str(pre + (i + start) + "" + (col[perm[i]] + start) + post, "", true).trim() == "") return false;
    }
    return true;
}

export function code_to_text(s = "") {
    return s.replaceAll("&nbsp;", " ").replaceAll("&quot;", "\"").replaceAll("&amp;", "&").replaceAll("&gt;", ">").replaceAll("&lt;", "<");
}

/**
 * Run functions on a canvas
 * @param {string} name Name of canvas
 * @param {any[]} fun Functions
 * @param {string[]} args Arguments
 * @param {any[]} vs Value of arguments
 */
export function run_canvas(name = "", fun = [], args = [], vs = []) {
    let cvs = get_elem(name);
    let ctx = cvs ? cvs.getContext("2d") : null;
    if (ctx) ctx.reset();
    if (fun.length) {
        let lines = "";
        for (let fi of fun) {
            if (typeof fi == "string") {
                lines += code_to_text(get_str(fi)) + "\n";
            }
            else if (typeof fi == "function") {
                if (lines) {
                    let f = Function("canvas", "context", ...args, lines);
                    f(cvs, ctx, ...vs);
                }
                lines = "";
                fi(cvs, ctx, ...vs);
            }
        }
        if (lines) {
            let f = Function("canvas", "context", ...args, lines);
            f(cvs, ctx, ...vs);
        }
    }
    else run_canvas(name, [fun], args, vs);
}

export function clear_three_canvas(scene, max = 5) {
    for (let i = scene.children.length - 1; i >= 0; i--) {
        let obj = scene.children[i];
        if (max > 0) clear_three_canvas(obj, max - 1);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
        obj.clear();
    }
    scene.clear();
}

export function run_three_canvas(name = "", fun = [], args = [], vs = []) {
    if (!fun.length) run_canvas(name, [fun], args, vs);
    let cvs = get_elem(name);
    let renderer = cvs.renderer || new THREE.WebGLRenderer({ canvas: cvs });
    let scene = cvs.scene || new THREE.Scene();
    clear_three_canvas(scene);
    scene.background = new THREE.Color("white");
    let camera = cvs.camera || new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 1);
    scene.add(camera);
    let light = cvs.light || new THREE.DirectionalLight("white", 100);
    scene.add(light);
    let ambient = cvs.ambient || new THREE.AmbientLight("white", 1);
    scene.add(ambient);
    let orbit = cvs.orbit || new OrbitControls(camera, renderer.domElement);
    if (!cvs.renderer) {
        function render() {
            renderer.render(scene, camera);
            if (orbit != 1) orbit.update();
            window.requestAnimationFrame(render);
        }
        window.requestAnimationFrame(render);
    }
    cvs.renderer = renderer;
    cvs.scene = scene;
    cvs.orbit = orbit;
    cvs.camera = camera;
    cvs.light = light;
    cvs.ambient = ambient;
    let lines = "";
    for (let fi of fun) {
        if (typeof fi == "string") {
            lines += code_to_text(get_str(fi)) + "\n";
        }
        else if (typeof fi == "function") {
            if (lines) {
                let f = Function("scene", "THREE", ...args, lines);
                f(scene, THREE, ...vs);
            }
            lines = "";
            fi(scene, ...vs);
        }
    }
    if (lines) {
        let f = Function("scene", "THREE", ...args, lines);
        f(scene, THREE, ...vs);
    }
}

export function dice_dots(i = 1, size = 1) {
    let pos = [];
    if (i == 1) pos = [[0.5, 0.5]];
    else if (i == 2) pos = [[0.2, 0.2], [0.8, 0.8]];
    else if (i == 3) pos = [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]];
    else if (i == 4) pos = [[0.2, 0.2], [0.2, 0.8], [0.8, 0.2], [0.8, 0.8]];
    else if (i == 5) pos = [[0.2, 0.2], [0.2, 0.8], [0.5, 0.5], [0.8, 0.2], [0.8, 0.8]];
    else if (i == 6) pos = [[0.2, 0.2], [0.2, 0.5], [0.2, 0.8], [0.8, 0.2], [0.8, 0.5], [0.8, 0.8]];
    return pos.map(p => [p[0] * size, p[1] * size]);
}

export function canvas_dots_texture(i = 1, size = 256, dot = size * 0.1, fade = 0) {
    let cvs = document.createElement("canvas");
    cvs.width = size;
    cvs.height = size;
    let ctx = cvs.getContext("2d");
    let color = fade >= 0 ? 255 : 0;
    ctx.fillStyle = "rgb(" + color + "," + color + "," + color + ")";
    ctx.fillRect(0, 0, size, size);
    let dc = Math.floor(255 / Math.abs(fade));
    for (let p of dice_dots(i, size)) {
        for (let f = 0; f <= Math.abs(fade); f++) {
            let reverse = 255 - color + (fade >= 0 ? 1 : -1) * (Math.abs(fade) - f) * dc;
            ctx.fillStyle = "rgb(" + reverse + "," + reverse + "," + reverse + ")";
            ctx.beginPath();
            ctx.arc(p[0], p[1], dot - f, 0, Math.PI * 2);
            ctx.fill();
            ctx.closePath();
        }
    }
    return new THREE.CanvasTexture(cvs);
}

export function canvas_texture(text = "", color = "black", size = 256, border = size / 16, width = border / 2) {
    let cvs = document.createElement("canvas");
    cvs.width = size;
    cvs.height = size;
    let ctx = cvs.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "white";
    ctx.fillRect(border, border, size - border * 2, size - border * 2);
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = (size - border * 2) + "px Arial";
    ctx.fillText(text, size / 2, size / 2, size - border * 2);
    return new THREE.CanvasTexture(cvs);
}

export function get_canvas(name = "", ctx = 1) {
    let cvs = get_elem(name);
    if (ctx == 3) {
        let param = { preserveDrawingBuffer: true };
        return [cvs, cvs.getContext("webgl2", param) || cvs.getContext("webgl", param)];
    }
    else if (ctx == 2) return [cvs, cvs.getContext("2d", { willReadFrequently: true })];
    else if (ctx) return [cvs, cvs.getContext("2d")];
    else return [cvs];
}

export function get_pixel(cvs, ctx, d = 4, three = false) {
    let data;
    if (three) {
        let w = ctx.drawingBufferWidth || cvs.width;
        let h = ctx.drawingBufferHeight || cvs.height;
        data = new Uint8Array(w * h * 4);
        ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, data);
    }
    else data = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
    let img = [];
    let row = [];
    let pixel = [];
    let cur = 0;
    for (let i = 0; i < cvs.width; i++) {
        row = [];
        for (let j = 0; j < cvs.height; j++) {
            pixel = [];
            for (let k = 0; k < 4; k++) {
                if (k < d) pixel.push(data[cur]);
                cur++;
            }
            row.push(d == 1 ? pixel[0] : pixel);
        }
        img.push(row);
    }
    return img;
}

export function canvas_diff(v1, x1, v2, x2, pre = 0) {
    let p1 = get_pixel(v1, x1, 4);
    let p2 = get_pixel(v2, x2, 4);
    return Math.max(n_row(p1) * n_col(p1), n_row(p2) * n_col(p2)) - count_color(p1, p2, pre, true);
}

export function canvas_count_color(cvs, ctx, color, pre = 0, all = true) {
    let pixel = get_pixel(cvs, ctx, color.length);
    return count_color(pixel, color, pre, all);
}

export function count_color(pixel, color, pre = 0, all = true) {
    let count = 0;
    if (is_mat(color)) {
        if (all) {
            for (let i = 0; i < Math.min(pixel.length, color.length); i++) {
                for (let j = 0; j < Math.min(pixel[i].length, color[i].length); j++) {
                    if (max_diff(pixel[i][j], color[i][j]) <= pre) count++;
                }
            }
        }
        else {
            let dd = 10;
            for (let di = 0; di < dd; di++) {
                for (let dj = 0; dj < dd; dj++) {
                    for (let i = 0; i < Math.min(pixel.length, color.length); i += dd) {
                        for (let j = 0; j < Math.min(pixel[i].length, color[i].length); j += dd) {
                            if (max_diff(pixel[i][j], color) <= pre) return 1;
                        }
                    }
                }
            }
        }
    }
    else {
        if (all) {
            for (let i = 0; i < pixel.length; i++) {
                for (let j = 0; j < pixel[i].length; j++) {
                    if (max_diff(pixel[i][j], color) <= pre) count++;
                }
            }
        }
        else {
            let dd = 10;
            for (let di = 0; di < dd; di++) {
                for (let dj = 0; dj < dd; dj++) {
                    for (let i = 0; i < pixel.length; i += dd) {
                        for (let j = 0; j < pixel[i].length; j += dd) {
                            if (max_diff(pixel[i][j], color) <= pre) return 1;
                        }
                    }
                }
            }
        }
    }
    return count;
}

export function put_pixel(cvs, ctx, data) {
    let img = [];
    let cur = 0;
    let id = ctx.createImageData(cvs.width, cvs.height);
    for (let i = 0; i < data.length; i++) {
        for (let j = 0; j < data[i].length; j++) {
            for (let k = 0; k < 4; k++) {
                if (k < data[i][j].length) id.data[cur] = data[i][j][k];
                else {
                    if (k < 3) id.data[cur] = data[i][j][data[i][j].length - 1];
                    else id.data[cur] = 255;
                }
                cur++;
            }
        }
    }
    ctx.putImageData(id, 0, 0);
}

/**
 * Grade the accuracy
 * @param {string} name The question name
 * @param {number[]} ans_y The answer
 * @param {number[]} true_y The solution
 * @param {number[]} level Percentages
 * @returns {any}
 */
export function grade_accuracy(name = "", ans_y = [], true_y = [], level = [0.5, 0.75, 0.85, 0.9, 0.95], message = "") {
    if (ans_y.length != true_y.length) {
        set_ans(0, name);
        grade_binary(name, 0, -1, incorrect_size_message(ans_y.length, true_y.length));
    }
    else {
        let levels = level.length ? level : [0.5, 0.75, 0.85, 0.9, 0.95];
        let count = count_equal(ans_y, true_y);
        let t_acc = count / ans_y.length;
        let list = acc_to_list(t_acc, levels);
        set_ans(vec_to_str_line(list), name);
        grade_vector(name, acc_to_list(1, levels), -1, "Your accuracy is " + Math.floor(t_acc * 100) + "%. To get full points, the accuracy needs to be above " + Math.floor(levels[levels.length - 1] * 100) + "%. " + message);
    }
}

/**
 * Convert accuracy to vectors according to the list of accuracies.
 * @param {number} acc Accuracy
 * @param {number[]} levels List of accuracies
 * @returns {number[]}
 */
export function acc_to_list(acc = 1, levels = [0.5, 0.75, 0.85, 0.9, 0.95]) {
    let n = levels.length;
    let list = rep(0, n);
    for (let i = 0; i < n; i++) {
        if (acc >= levels[i]) list[i] = levels[i];
    }
    return list;
}

/**
 * Make sure the grades of the parts sum up to the total
 * @param {number|number[]} grades The grades
 * @param {string} name The question name
 * @param {number} len The number of parts
 * @returns {number[]}
 */
export function fix_grade(grades = [-1], name = "", len = -1) {
    let total = get_total(name);
    if (is_vec(grades)) {
        if (len <= 0 || total < 0) return [];
        else if (grades[0] == undefined || grades[0] < 0) return split_grade(total, len);
        else {
            let sum = grades.reduce((g, s) => s + Math.max(g, 0));
            let gs = grades.map(g => Math.round(Math.max(g, 0) / sum * total));
            let new_sum = gs.reduce((g, s) => s + g);
            gs[gs.length - 1] += new_sum - total;
            return gs;
        }
    }
    else {
        if (grades < 0 || grades > total) {
            if (len <= 1) return [total];
            else return split_grade(total, len);
        }
        else return [grades];
    }
}

/**
 * Split x into n equal integers, first few many 1 larger
 * @param {number} x Total grade
 * @param {number} n Number of questions
 * @returns {number[]}
 */
export function split_grade(x = 0, n = 1) {
    if (n <= 0) return [];
    let count = Math.floor(x / n);
    let remain = x - n * count;
    let grades = [];
    for (let i = 0; i < n; i++) {
        if (i < remain) grades.push(count + 1);
        else grades.push(count);
    }
    return grades;
}

export function load_blanks_page(file = "@loading") {
    let ans = get_str(file).split("\n");
    let cur_blank = "";
    let cur_ans = "";
    for (let line of ans) {
        if (line.startsWith("@")) {
            if (cur_blank != "") {
                set_str(cur_ans, cur_blank);
                if (cur_blank == "@id") gen_questions();
            }
            cur_blank = line;
            cur_ans = "";
        }
        else cur_ans += (cur_ans == "" ? "" : "\n") + line;
    }
    if (cur_blank != "") set_str(cur_ans, cur_blank);
}

export function gen_comp_page(name = "") {
    let add = name ? "_" + name : "";
    let warn = "";
    let wisc = get_set_str("@wisc" + add, "test");
    if (wisc.includes("@")) wisc = wisc.substring(0, wisc.indexOf("@"));
    if (wisc == "test") warn += "No wisc ID.";
    let group = get_set_num("@group" + add, 0);
    let max_group = get_num("@max_group" + add, 2);
    if (group < 0 || group > max_group) {
        warn += (warn ? "\n" : "") + "Invalid group number.";
        group = clamp(group, 0, max_group);
    }
    let icon = get_set_str("@icon" + add, "");
    if (icon.trim().length < 2) {
        warn += (warn ? "\n" : "") + (icon.length ? "Invalid icon." : "No icon.");
        icon = "joy";
    }
    let id = get_set_str("@id" + add, "");
    if (id == "") warn += (warn ? "\n" : "") + "No ID.";
    let max_id = get_num("@max_id" + add, 4);
    id = pad_str(id, max_id, true, true, "0");
    if (isNaN(id)) {
        warn += (warn ? "\n" : "") + "Invalid ID.";
        id = "0".repeat(max_id);
    }
    if (get_str("@net1" + add, "") == "") warn += (warn ? "\n" : "") + "Missing network 1: a random network is used instead.";
    if (get_str("@net2" + add, "") == "") warn += (warn ? "\n" : "") + "Missing network 2: a random network is used instead.";
    let nos = get_set_vec("@net1_size" + add, [1, -1, 1, -1, 1, -1, 1, -1]);
    let nts = get_set_vec("@net2_size" + add, [1, -1, 1, -1, 1, -1, 1, -1]);
    let no = get_set_weights("@net1" + add, example_weights(nos, true));
    let nt = get_set_weights("@net2" + add, example_weights(nts, true));
    if (warn == "") warn = "Correct format.";
    set_str(warn, "@note" + add);
    let out = "** wisc : " + wisc + "\n" + "** group : " + group + "\n" + "** icon : " + icon + "\n" + "** id : " + id;
    out += "\n** weights : \n" + weights_to_str_line(no, 8);
    out += "\n** second : \n" + weights_to_str_line(nt, 8);
    set_str(out, "@out" + add);
}

/**
 * Generate example weights for a neural network layer
 * @param {number[]} size The sizes of the layers
 * @param {boolean} bias Whether to include a bias term
 * @returns {number[][]}
 */
export function example_weights(size, bias = true) {
    let sz = [];
    for (let i = 0; i < size.length - 1; i += 2) {
        if (size[i] > 0) sz.push(size[i]);
        else if (size[i + 1] > 0) sz.push(size[i + 1]);
        else sz.push(2);
    }
    return rand_weights(sz, bias);
}

/**
 * Generate random weights for a neural network layer
 * @param {number[]} size The sizes of the layers
 * @param {boolean} bias Whether to include a bias term
 * @returns {number[][]}
 */
export function rand_weights(size, bias = true) {
    let w = [];
    for (let i = 1; i < size.length; i++) w.push(rand(-1, 1, size[i - 1] + (bias ? 1 : 0), size[i]));
    return w;
}

/**
 * The main grading function
 * @returns {number[]}
 */
export function grade() {
    return collect(true);
}

/**
 * The main grading function
 * @returns {number[]}
 */
export function grade_submit(name = "submit") {
    let txt = collect(true);
    get_elem(name + "_check").checked = true;
    get_elem(name + "_button").click();
    return txt;
}

/**
 * The main grading export function (gives zero)
 * @returns {number[]}
 */
export function grade_zero() {
    return collect(false);
}

/**
 * The main grading function
 * @param {boolean} evaluate Whether to evaluate
 * @returns {number[]}
 */
export function collect(evaluate = true) {
    let grad = 0;
    let grades = [];
    let total = 0;
    let comment = "";
    let point = 0;
    let out_of = 0;
    let note = "ID: " + get_id() + get_br();
    let submit = get_elem("@submit_id");
    let names = get_global("id", "order", get_str("@questions", "1,2,3,4,5,6,7,8,9,10").split(","));
    let questions = get_func("questions");
    let canvas = get_num("@total_canvas", 0);
    let message = get_id() + ":";
    try {
        questions(false);
    }
    catch (error) {
        console.log(error);
        note += "There is an error in grading. Please notify the instructor through email or private Piazza post." + get_br();
        note += "Error message: " + String(error).replace("\n", " ~ ") + get_br();
    }
    let assign = get_str("@assignment", "m0");
    let save = "##" + assign.charAt(0) + ": " + assign.substring(1) + "\n";
    save += "##id: " + get_id() + "\n";
    let store = get_global("id", "store", names);
    let line = "";
    for (let i in names) {
        let index = Number(i) + 1;
        point = get_grade(names[i]) || 0;
        out_of = get_total(names[i]) || 0;
        comment = get_comment(names[i]) || "";
        save += "##" + index + ": " + save_ans(store[i]) + "\n";
        message += point + "/" + out_of + "+";
        if (evaluate && point >= out_of) line = "Question " + index + " is correct. (" + point + "/" + out_of + ") " + (comment.trim().startsWith("\\\\") ? comment : "") + get_br();
        else if (evaluate) line = "Question " + index + " is incorrect. (" + point + "/" + out_of + ") " + comment.trim() + get_br();
        else line = "Question " + index + " is not graded. (" + 0 + "/" + out_of + ") " + comment.trim() + get_br();
        set_str(line, "temp_grade_" + index);
        note += line;
        grades.push(point);
        grad += point;
        total += out_of;
        set_grade(names[i], 0, "", true);
        if (submit) {
            set_str(save_ans(names[i]), "@submit_a" + names[i]);
            set_str("" + point, "@submit_g" + names[i]);
        }
    }
    note += "Grade: " + (evaluate ? grad : "?") + " out of " + total + "." + get_br();
    if (canvas > 0) note += "Grade on Canvas: " + (evaluate ? Math.ceil(clamp(grad / total * canvas, 0, canvas)) : "?") + " out of " + canvas + " if the code is submitted on Canvas with proper attribution." + get_br();
    message += "=" + grad + "/" + total;
    note += "Code: " + (evaluate ? gen_str(message) : "");
    set_str(note, "comment");
    set_str(save + "\n##0:\n" + replace(note, get_br(), "\n"), "output");
    if (submit) {
        set_str(get_id(), "@submit_id");
        set_str(assign.substring(1), "@submit_n");
        set_str("" + grad, "@submit_g");
    }
    grades.push(grad);
    set_str("", "submit_message");
    return grades;
}

/**
 * Save the answers
 * @param {string} name The field
 * @returns 
 */
export function save_ans(name = "") {
    let field = get_str("@answer_" + name);
    let ans = "";
    if (field) ans = get_str("@answer_" + name, "").split("\n").join(";;");
    else ans = "\n" + get_str(name, "", true);
    if (ans.trim() == "") {
        ans = get_str("@answer1_" + name, "");
        if (ans.trim() != "") {
            let choice = ans;
            let cur = 2;
            while (choice != "") {
                choice = get_str("@answer" + String(cur) + "_" + name, "");
                ans += (choice == "" ? "" : ";;") + choice;
                cur++;
            }
        }
    }
    return ans;
}

export function get_qn() {
    let files = "@loadings";
    let all = get_str(files, "").split("$$$$$");
    let list = "";
    for (let student of all) {
        let ans = student.split("\n");
        let id = ans.find(a => a.startsWith("ID:"));
        if (id) {
            let temp = "";
            for (let s of ans) {
                if (temp == "" && s.trim().startsWith(get_str("@qn", "10") + ":")) {
                    temp = s.trim().substring(s.indexOf(":") + 1).trim();
                    if (temp.endsWith("<br>")) temp = temp.substring(0, temp.length - 4).trim();
                    list += temp + "\n";
                }
            }
            if (temp == "") list += "0\n";
        }
    }
    set_str(list, "@q9");
}

/**
 * Load the answers
 * @param {string} file Text field to load the answers
 */
export function load_ans_page(file = "@loading") {
    let ans = get_str(file).split("##");
    let set = false;
    let list = get_str("@questions", "1,2,3,4,5,6,7,8,9,10").split(",");
    let order = [];
    let store = [];
    for (let a of ans) {
        let cur = a.trim();
        let sep = cur.indexOf(" ") > 0 ? Math.min(cur.indexOf(":"), cur.indexOf(" ")) : cur.indexOf(":");
        let name = cur.substring(0, sep).toLowerCase();
        let content = cur.substring(sep + 1).trim();
        if (name == "id") {
            set_str(content.split(";")[0], "id");
            gen_questions();
            set = true;
            order = get_global("id", "order", list);
            order = get_global("id", "store", order);
        }
        else if (set && name != "0") load_ans(order[Number(name) - 1], content);
    }
}

/**
 * Load the answers back to a question
 * @param {string} name The name of the question
 * @param {string} line The line to load
 */
export function load_ans(name = "", line = "") {
    let field = get_elem("@answer_" + name);
    let text = get_elem(name);
    if (field) {
        let list = line.split(";;");
        let ans = list.join("\n");
        if (ans.trim() != "") {
            set_ans(ans, name);
            let type = get_str("@load_" + name).trim();
            if (starts_with(type, ["graph", "line", "grid", "select"])) {
                let canvas = "canvas_" + name;
                let objects = get_canvas_objects(canvas);
                if (type == "graph") {
                    let graph = mat_to_digraph(str_to_mat_line(ans));
                    scale_to_canvas(graph, "canvas_" + name);
                    for (let item of graph) {
                        if (item.type == "node") {
                            let match = get_object_by_value(objects, "id", item.id);
                            if (match.length) {
                                item.name = match[0].name;
                                item.bg = true;
                            }
                        }
                    }
                    objects.length = 0;
                    objects.push(...graph);
                }
                else if (type == "line") {
                    let vec = str_to_vec(ans, false, ",");
                    remove_object_by_type(objects, "ln");
                    objects.push({ type: "ln", x0: vec[0], y0: vec[1], x1: vec[2], y1: vec[3], ar: "->" });
                }
                else if (type == "grid") {
                    let grid = get_object_by_type(objects, "grid");
                    if (grid.length) grid[0].mat = str_to_mat_line(ans, false);
                }
                else if (type == "select") {
                    let mat = str_to_mat_line(ans, false);
                    for (let obj of objects) {
                        if (obj.type == "node") {
                            let id = get_num(obj.id, 0);
                            if (mat[id][id]) obj.sel = true;
                        }
                        else if (obj.type == "edge") {
                            let ids = obj.id.split("-");
                            let id1 = get_num(ids[0], 0);
                            let id2 = get_num(ids[1], 0);
                            if (id1 != id2 && mat[id1][id2]) obj.sel = true;
                        }
                    }
                }
                refresh_paint(canvas);
            }
            else if (type == "slider") {
                let list = str_to_vec(ans, false, ",");
                let seq = str_seq(1, list.length, 1, "answer", "_" + name);
                set_str(list, seq);
                let txt = str_seq(1, list.length, 1, "value", "_" + name);
                set_str(list, txt);
                set_str("1", "update_" + name);
            }
        }
    }
    else if (text) set_str(line, name);
    else {
        let choices = line.split(";;");
        for (let i in choices) {
            let box = get_elem("@answer" + String(1 + Number(i)) + "_" + name);
            let type = get_elem_type(box);
            if (ends_with(type, "checkbox")) box.checked = choices[i].trim().toLowerCase().startsWith("t");
            else if (box) box.value = choices[i];
        }
    }
}
//#endregion

//#region Math.js Functions
/**
 * Evaluate a string expression
 * @param {string} s The string to evaluate
 * @param {number} def The default return value
 * @returns {number|number[]|number[][]}
 */
export function math_eval(s = "", def = 0) {
    try {
        let t = math.evaluate(s);
        if (String(t).trim().startsWith("[[")) return str_to_mat(String(t), false);
        else if (String(t).trim().startsWith("[")) return str_to_vec(String(t), false);
        else if (isNaN(Number(t))) return def;
        else return Number(t);
    }
    catch (err) {
        return def;
    }
}

/**
 * Evaluate a string expression at some point
 * @param {string} s The string to evaluate
 * @param {string[]|string} x The string variable names
 * @param {number[]|number} v The values of x
 * @param {number} def The default return value
 * @returns {any}
 */
export function math_eval_at(s = "", x = ["x"], v = [0], def = 0) {
    try {
        let param = {};
        if (is_vec(x)) x.forEach((xi, i) => param[xi] = v[i]);
        else param[x] = v;
        let t = math.evaluate(s, param);
        if (String(t).trim().startsWith("[[")) return str_to_mat(String(t), false);
        else if (String(t).trim().startsWith("[")) return str_to_vec(String(t), false);
        else if (isNaN(Number(t))) return def;
        else return Number(t);
    }
    catch (err) {
        return def;
    }
}

/**
 * Evaluate a string expression at some point
 * @param {string} s The string to evaluate
 * @param {string[]|string} x The string variable names
 * @returns {any}
 */
export function math_to_fun(s = "", x = ["x"]) {
    try {
        let parser = math.parser();
        parser.evaluate("f(" + (is_vec(x) ? x.join(", ") : x) + ") = " + s);
        return parser.get("f");
    }
    catch (err) {
        return x => x;
    }
}

/**
 * Simplify a string expression
 * @param {string} s The string to evaluate
 * @param {string} def The default return value
 * @returns {string}
 */
export function math_simp(s = "", def = s) {
    try {
        let t = math.simplify(s);
        return math.format(t);
    }
    catch (err) {
        return def;
    }
}

/**
 * Convert to tex
 * @param {string|string[]} s The strings 
 * @param {number} dollar Dollar
 * @returns {any}
 */
export function to_tex(s = "", dollar = 1) {
    if (is_vec(s)) return s.map(si => to_tex(s, dollar));
    else {
        try {
            let tex = math.parse(s).toTex({ parenthesis: "auto" });
            if (tex == "undefined") return s;
            if (dollar == 2) return "\\[" + tex + "\\]";
            else if (dollar == 1) return "\\(" + tex + "\\)";
            else return tex;
        }
        catch (err) {
            print_error("Cannot convert to latex: " + s);
            return s;
        }
    }
}

/**
 * Preprocess tex conversion for special symbols
 * @param {string} s Text
 * @returns {any}
 */
export function pre_tex(s = "") {
    s = s.replace("^*", "^888");
    return s;
}

/**
 * Post-process tex conversion for special symbols
 * @param {string} s Tex
 * @returns {any}
 */
export function post_tex(s = "") {
    s = s.replace("^{888}", "^{\\star}");
    return s;
}

/**
 * Process a^b_c and other stuff
 * @param {string} s Original string 
 * @param {boolean} line Whether it is single line
 * @returns {any}
 */
export function display_text(s = "", line = false) {
    if (!line) return s.split("\n").map(si => display_text(si, true));
    else {
        let t = "";
        let bt = subscript_table(false);
        let pt = subscript_table(true);
        let o = "";
        let n = 0;
        let sup = false;
        let sub = false;
        for (let i = 0; i < s.length; i++) {
            o = s.charAt(i);
            if (o == "^") {
                sup = true;
                sub = false;
            }
            else if (o == "_") {
                sub = true;
                sup = false;
            }
            else if (sup) {
                n = pt[o];
                if (n) t += String.fromCharCode(n);
                else {
                    sup = false;
                    t += o;
                }
            }
            else if (sub) {
                n = bt[o];
                if (n) t += String.fromCharCode(n);
                else {
                    sub = false;
                    t += o;
                }
            }
            else t += o;
        }
        return t;
    }
}

// https://unicode.org/Public/emoji/15.0/ TODO get this to work too

export function subscript_table(sup = false) {
    let t = {};
    t["a"] = sup ? 7491 : 8336;
    t["b"] = sup ? 7495 : 7526;
    t["c"] = sup ? 7580 : 0;
    t["d"] = sup ? 7496 : 0;
    t["e"] = sup ? 7497 : 8337;
    t["f"] = sup ? 7584 : 0;
    t["g"] = sup ? 7501 : 0;
    t["h"] = sup ? 688 : 8341;
    t["i"] = sup ? 7590 : 7522;
    t["j"] = sup ? 690 : 11388;
    t["k"] = sup ? 7503 : 8342;
    t["l"] = sup ? 737 : 8343;
    t["m"] = sup ? 7504 : 8344;
    t["n"] = sup ? 8319 : 8345;
    t["o"] = sup ? 7506 : 8338;
    t["p"] = sup ? 7510 : 8346;
    t["q"] = sup ? 5227 : 0;
    t["r"] = sup ? 691 : 7523;
    t["s"] = sup ? 738 : 8347;
    t["t"] = sup ? 7511 : 8348;
    t["u"] = sup ? 7512 : 7524;
    t["v"] = sup ? 7515 : 7525;
    t["w"] = sup ? 695 : 0;
    t["x"] = sup ? 739 : 8339;
    t["y"] = sup ? 696 : 0;
    t["z"] = sup ? 7611 : 0;
    t["A"] = sup ? 7468 : 0;
    t["B"] = sup ? 7470 : 0;
    t["C"] = sup ? 7580 : 0;
    t["D"] = sup ? 7472 : 0;
    t["E"] = sup ? 7473 : 0;
    t["F"] = sup ? 7584 : 0;
    t["G"] = sup ? 7475 : 0;
    t["H"] = sup ? 7476 : 0;
    t["I"] = sup ? 7477 : 0;
    t["J"] = sup ? 7478 : 0;
    t["K"] = sup ? 7479 : 0;
    t["L"] = sup ? 7480 : 0;
    t["M"] = sup ? 7481 : 0;
    t["N"] = sup ? 7482 : 0;
    t["O"] = sup ? 7484 : 0;
    t["P"] = sup ? 7486 : 0;
    t["Q"] = sup ? 0 : 0;
    t["R"] = sup ? 7487 : 0;
    t["S"] = sup ? 738 : 0;
    t["T"] = sup ? 7488 : 0;
    t["U"] = sup ? 7489 : 0;
    t["V"] = sup ? 11389 : 0;
    t["W"] = sup ? 7490 : 0;
    t["X"] = sup ? 739 : 0;
    t["Y"] = sup ? 696 : 0;
    t["Z"] = sup ? 7611 : 0;
    t["0"] = sup ? 8304 : 8320;
    t["1"] = sup ? 185 : 8321;
    t["2"] = sup ? 178 : 8322;
    t["3"] = sup ? 179 : 8323;
    t["4"] = sup ? 8308 : 8324;
    t["5"] = sup ? 8309 : 8325;
    t["6"] = sup ? 8310 : 8326;
    t["7"] = sup ? 8311 : 8327;
    t["8"] = sup ? 8312 : 8328;
    t["9"] = sup ? 8313 : 8329;
    t["+"] = sup ? 8314 : 8330;
    t["-"] = sup ? 8315 : 8331;
    t["="] = sup ? 0 : 8332;
    t["("] = sup ? 8317 : 8333;
    t[")"] = sup ? 8318 : 8334;
    t["."] = 46;
    return t;
}

/**
 * Evaluate a math expression
 * @param {string} s The string or field name
 * @param {number} def The default number
 * @returns {number}
 */
export function get_eval(s = "", def = 0) {
    try {
        let value = Number(math.evaluate(s));
        if (isNaN(value) || !isFinite(value)) return def;
        else return value;
    }
    catch (err) {
        print_error("Cannot evaluate: " + s);
        return def;
    }
}
//#endregion

//#region Page Functions
export function math_page(m = "", dis = m + "_display", cod = m + "_code", result = m + "_result") {
    let s = get_str(m);
    set_str("$$" + s, dis);
    MathJax.typeset();
    set_str("<code>" + to_tex(s, 2) + "</code>", cod);
    set_str(String(math_eval(s)), result);
}

export function math_eval_page(m = "", cal = m, vec = "") {
    let s = get_str(m, "");
    let val = "";
    let vs = s.split("\n");
    for (let i in vs) {
        if (vec) vs[i] = "[" + trim(vs[i], ["[", "]"]) + "]";
        if (vs[i].trim() != "") {
            let cv = math_eval(vs[i], Number.POSITIVE_INFINITY);
            if (Number(i) > 0) val += ";;";
            if (cv == Number.POSITIVE_INFINITY && vs[i].includes(",")) {
                cv = math_eval("[" + vs[i] + "]", 0);
                if (cv == 0) val += "0";
                else if (is_vec(cv)) val += cv.join(",");
            }
            else val += cv;
        }
    }
    set_str(val, cal);
}

export function math_simp_page(m = "", cal = m) {
    let s = get_str(m, "");
    let val = "";
    if (s != "") val = math_simp(s, s);
    set_str(val, cal);
}

export function pca_page(data = "") {
    let obj = get_canvas_objects(data);
    let x = get_mat_from_objects(obj);
    if (x.length > 1) {
        let pc = pca(x);
        let means = col_mean(x);
        for (let i = 0; i < pc.length; i++) obj.push({ type: "line", x0: means[0], y0: means[1], x1: means[0] + pc[i][0] * 100, y1: means[1] + pc[i][1] * 100 });
    }
    two_paint(data, obj);
}

export function k_means_page(data = "", cluster = "", max = "100") {
    let obj = get_canvas_objects(data);
    let x = get_mat_from_objects(obj);
    if (x.length > 1) {
        let nc = clamp(round(get_num(cluster, 1), 0), 1, x.length);
        let init = [];
        let rect = get_object_by_type(obj, "rect");
        if (rect.length > 0) {
            for (let i = rect.length - 1; i >= 0; i--) {
                init.push([0.5 * (rect[i].x0 + rect[i].x1), 0.5 * (rect[i].y0 + rect[i].y1)]);
            }
        }
        let c = train_k_means(x, nc, { l: 2, initial: init, max_iter: Math.max(1, Number(max)) });
        let center = c.center;
        let y = c.cluster;
        let col = vec_to_color(y, nc);
        set_object_by_type(obj, "point", "fill", col);
        remove_object_by_type(obj, "rect");
        let cc = 10;
        let wheel = color_wheel(nc);
        center.forEach((c, i) => obj.push({ type: "rect", x0: c[0] - cc, y0: c[1] - cc, x1: c[0] + cc, y1: c[1] + cc, col: wheel[i] }));
        two_paint(data, obj);
    }
}

export function rand_2d_page(n = "10", field = "data") {
    let mat = rand(-1, 1, get_num(n), 2);
    set_str(mat_to_str_line(mat, 2), field);
}

export function rand_2d_norm_page(n = "10", field = "data") {
    let mat = rand_bi_norm([0, 0], [[1, rand() * 2 - 1], [0, 1]], get_num(n));
    set_str(mat_to_str_line(mat, 2), field);
}

export function rand_2d_class_page(n = "10", field = "data") {
    let mat = rand(-1, 1, get_num(n), 2);
    let pts = mat.map(m => [rand_int(0, 2), ...m]);
    set_str(mat_to_str_line(pts, 2), field);
}

export function rand_2d_sep_class_page(n = "10", field = "data") {
    let mat = rand(-1, 1, get_num(n), 2);
    let a = rand(-1, 1);
    let y = xor_label(mat, [a, 1, a > 0 ? -1 : 1]);
    let pts = mat.map((m, i) => [y[i], ...m]);
    set_str(mat_to_str_line(pts, 2), field);
}

export function load_points_page(field = "data", canvas = "canvas") {
    let str = get_str(field_name(field));
    if (str.trim() != "") {
        let mat = str_to_mat_line(str);
        let pts = mat_to_points(mat);
        scale_bounding_box(pts, get_bounding_box(pts), get_canvas_bounding_box(canvas));
        two_paint(canvas, pts);
    }
}

export function load_points_class_page(field = "data", canvas = "canvas") {
    let str = get_str(field_name(field));
    if (str.trim() != "") {
        let design = str_to_mat_line(str);
        let mat = design.map(x => [x[1] || 0, x[2] || 0]);
        let y = design.map(x => x[0] || 0);
        let pts = mat_to_points(mat, y);
        scale_bounding_box(pts, get_bounding_box(pts), get_canvas_bounding_box(canvas));
        two_paint(canvas, pts);
    }
}

/**
 * The page version of hierarchical cluster
 * @param {string} data Date field name
 * @param {string} canvas Canvas name
 * @param {string} cluster Number cluster field name
 * @returns {any}
 */
export function h_cluster_page(data = "data", canvas = "canvas", cluster = "n_cluster") {
    let obj = get_canvas_objects(data);
    let x = get_mat_from_objects(obj);
    if (x.length > 1) {
        let nc = clamp(round(get_num(cluster, 1), 0), 1, x.length);
        let h = train_h_cluster(x, nc, { l: 2, method: "single" });
        let c = h.cluster;
        let t = h.tree;
        let edges = t.map((ci, i) => [...x[ci], ...x[i]]);
        let col = vec_to_color(c, x.length);
        set_object_by_type(obj, "point", "fill", col);
        remove_object_by_type(obj, "line");
        let lines = mat_to_lines(edges);
        obj.push(...lines);
        two_paint(data, obj);
        if (x.length <= 10) {
            let g = h.graph;
            let o = mat_to_tree(g, g.length - 1);
            scale_bounding_box(o, get_bounding_box(o), get_canvas_bounding_box(canvas));
            two_paint(canvas, o);
        }
    }
}

/**
 * The page version of hierarchical cluster
 * @param {string} data Date field name
 * @param {string} canvas Canvas name
 * @param {string} cluster Number cluster field name
 * @returns {any}
 */
export function h_cluster_step_page(data = "data", canvas = "canvas", cluster = "n_cluster") {
    let nc = get_num(cluster);
    let obj = get_canvas_objects(data);
    let n = count_object_by_type(obj, "point");
    if (n > 1) {
        nc = clamp(nc, 1, n) - 1;
        if (nc < 1) nc = n;
        set_str(nc, cluster);
        h_cluster_page(data, canvas, "" + nc);
    }
}

export function ascii_page(str = "@str", ascii = "@ascii", reverse = "f") {
    if (str_to_bool(get_str(reverse))) {
        let mat = str_to_mat_line(get_str(ascii));
        let as = mat.map(mi => String.fromCharCode(...mi)).join("\n");
        set_str(as, str);
    }
    else {
        let txt = get_str(str).split("\n");
        let mat = [];
        let row = [];
        let line = "";
        for (let i = 0; i < txt.length; i++) {
            row = [];
            line = txt[i];
            for (let j = 0; j < line.length; j++) row.push(line.charCodeAt(j));
            mat.push(row);
        }
        set_str(mat_to_str_line(mat), ascii);
    }
}

export function bar_chart_page(data = "@data", output = "@canvas", lab = "@lab", max = "0", name = "Title,X,Y", color = "white,black") {
    let tx = get_str(data, "").trim();
    let x = tx.includes("\n") ? str_to_mat_line(tx) : str_to_vec(tx);
    let x_lab = lab.split("\n")[0];
    let y_lab = lab.includes("\n") ? lab.split("\n")[1] : "";
    let c0s = get_str(color).split(",");
    let c0 = c0s[c0s.length - 1];
    if (is_mat(x) && c0s.length >= 2) c0 = color_seq(c0s[0], c0s[1], n_col(x, false, true), 1);
    let obj = mat_to_bar_chart(x, { x_lab: str_to_str_vec(get_str(x_lab)), y_lab: str_to_str_vec(get_str(y_lab)), y_max: get_num(max), names: str_to_str_vec(get_str(name)), color: c0, sp: (n_elem(x) < get_size("disc") ? "o" : "") });
    set_state("viz", output);
    scale_to_canvas(obj, output, 0.1);
    two_paint(output, obj);
}

export function line_plot_page(data = "@data", output = "@canvas", x_lab = "", y_lab = "", name = "Title,X,Y", color = "white,black") {
    let tx = get_str(data, "").trim();
    let x = tx.includes("\n") ? str_to_mat_line(tx) : str_to_vec(tx);
    let c0s = str_to_str_vec(get_str(color));
    let c0 = c0s[c0s.length - 1];
    if (is_mat(x) && c0s.length >= 2) c0 = color_seq(c0s[0], c0s[1], n_row(x), 1);
    let m = is_mat(x) ? n_col(x, false, true) : x.length;
    let obj = mat_to_line_plot(seq(1, m, 1), x, { x_lab: str_to_str_vec(get_str(x_lab)), y_lab: str_to_str_vec(get_str(y_lab)), names: str_to_str_vec(get_str(name)), color: c0, sp: (n_elem(x) < get_size("disc") ? "o" : "") });
    set_state("viz", output);
    scale_to_canvas(obj, output, 0.1);
    two_paint(output, obj);
}

export function plot_fun_page(fun = "@f", plot = "@plot", x = "x", a = "0", b = "1", n = "101", color = "green") {
    let str = get_str(fun, "").trim();
    if (str.trim() != "") {
        let a0 = get_num(a, 0);
        let b0 = get_num(b, 0);
        let n0 = get_num(n, 101);
        let v = get_str(x, "x");
        if (str.includes(";;")) str = str.split(";;").map(si => get_str(si, "")).join("\n");
        let list = str.split("\n");
        let fs = list.map(li => math_to_fun(li, v));
        let obj = fun_to_line_plot(fs, a0, b0, n0, { t0: 3, color: color.split(","), names: ["Function Plot", v, "f(" + v + ")"] });
        set_state("viz", plot);
        two_paint(plot, obj);
    }
}

export function plot_two_fun_page(fun1 = "@f1", fun2 = "@f2", plot = "@plot", x = "x", a = "0", b = "1", n = "500", color = "green,blue") {
    let f1 = get_str(fun1, "").trim();
    let f2 = get_str(fun2, "").trim();
    plot_fun_page((f1 + "\n" + f2).trim(), plot, x, a, b, n, color);
}

export function mat_to_vec_field(mat = [[[0, 0]]], params = {}) {
    let n = n_row(mat);
    let m = n_col(mat);
    let obj = [];
    let scale = 0.5;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) obj.push({ type: "line", x0: i + 0.5, y0: j + 0.5, x1: i + 0.5 + scale * mat[i][j][0], y1: j + 0.5 + scale * mat[i][j][1], ar: true });
    }
    return obj;
}

export function plot_rl_page(value = "", value_plot = "", policy = "", policy_plot = "", grid = "") {
    let v = grid ? reshape(get_vec(value, [0]), -1, get_num(grid)) : get_mat(value, [[0]]);
    let ny = v.length;
    let nx = v[0].length;
    let obj = [{ type: "grid", x0: 0, y0: 0, x1: nx, y1: ny, mat: scale_to(v, ...ext(v), 0, 1), c0: "", c1: ["white", "black"] }];
    two_paint(value_plot, obj);
    let pi = grid ? reshape(get_vec(policy, [0]), -1, get_num(grid)) : get_mat(policy, [[0]]);
    let dir = ud_lr_dir(2, false);
    pi = pi.map(pii => pii.map(pij => dir[pij]));
    let obi = mat_to_vec_field(pi);
    two_paint(policy_plot, obi);
}

export function heat_map_page(data = "@data", output = "@canvas", x_lab = "", y_lab = "", name = "Title,X,Y", color = "white,black") {
    let x = str_to_mat_line(get_str(data));
    let obj = mat_to_mat_plot(x, { x_lab: str_to_str_vec(get_str(x_lab)), y_lab: str_to_str_vec(get_str(y_lab)), names: str_to_str_vec(get_str(name)), color: str_to_str_vec(color), sp: (n_elem(x) < get_size("disc") ? "o" : "") });
    set_state("viz", output);
    scale_to_canvas(obj, output, 0.1);
    two_paint(output, obj);
}

export function bar_chart_three_page(data = "@data", output = "@canvas", x_lab = "", y_lab = "", z_lab = "", name = "Title,X,Y,Z", color = "white,black") {
    let x = str_to_mat_line(get_str(data));
    let c1s = get_str(color).split(",");
    let c1 = color_seq(c1s[0], c1s[1], n_row(x), 1);
    let obj = mat_to_bar_chart_three(x, { c1s: c1, x_lab: str_to_str_vec(get_str(x_lab)), y_lab: str_to_str_vec(get_str(y_lab)), z_lab: str_to_str_vec(get_str(z_lab)), names: str_to_str_vec(get_str(name)), pts: n_elem(x) < 500 });
    three_paint(output, obj, "viz");
}

export function surface_plot_page(data = "@data", output = "@canvas", x_lab = "", y_lab = "", z_lab = "", name = "Title,X,Y,Z", color = "white,black") {
    let x = str_to_mat_line(get_str(data));
    let c1s = get_str(color).split(",");
    let c1 = color_seq(c1s[0], c1s[1], n_row(x), 1);
    let obj = mat_to_line_three(x, { c1s: c1, x_lab: str_to_str_vec(get_str(x_lab)), y_lab: str_to_str_vec(get_str(y_lab)), z_lab: str_to_str_vec(get_str(z_lab)), names: str_to_str_vec(get_str(name)), sp: true, pts: n_elem(x) < 500 });
    three_paint(output, obj, "viz");
}

export function plot_mat_page(data = "@mat", output = "@plot") {
    let str = get_str(data, "");
    let mat = (str.trim() == "" ? rand(0, 1, 5, 5) : matlab_to_mat(str));
    set_str(mat_to_str_line(mat, 4), data);
    let plots = output.split(",");
    let n = n_row(mat);
    let m = n_col(mat, false, true);
    let ys = str_seq(1, m, 1).join(",");
    let xs = str_seq(1, n, 1).join(",");
    let zs = str_seq(1, Math.max(n, m), 1).join(",");
    let c0 = get_str("c0", "", true).toLowerCase();
    let c1 = get_str("c1", "", true).toLowerCase();
    if (c0 == c1) {
        c0 = "white";
        if (c1 == "white") c1 = "black";
    }
    if (c1 == "white") {
        c1 = c0;
        c0 = "white";
    }
    for (let plot of plots) {
        if (plot.includes("hist3")) bar_chart_three_page(data, plot, xs, ys, "", "Bar Chart,Rows,Columns,Value", c0 + "," + c1);
        else if (plot.includes("hist")) bar_chart_page(data, plot, xs + "\n" + ys, "", "Bar Chart,Rows,Value", c0 + "," + c1);
        else if (plot.includes("line3")) surface_plot_page(data, plot, xs, ys, "", "Surface Plot,Rows,Columns,Value", c0 + "," + c1);
        else if (plot.includes("line")) line_plot_page(data, plot, xs, ys, "Line Plot,Columns,Value", c0 + "," + c1);
        else heat_map_page(data, plot, zs, zs, "Heat Map,Columns,Rows", c0 + "," + c1);
    }
}

export function rand_mat_page(data = "@mat", nt = "@n", mt = "@m", at = "@a", bt = "@b", int = "false", normal = "false") {
    if (data.startsWith("@") && data.includes(";")) data.split(";").forEach(d => rand_mat_page(d, nt, mt, at, bt, int));
    else {
        let n = Math.max(get_num(nt, 3), 1);
        let m = Math.max(get_num(mt, 3), 1);
        let a = get_num(at, 0);
        let b = get_num(bt, 1);
        let aa = Math.min(a, b);
        let bb = Math.max(a, b);
        let it = get_boo(int);
        let nm = get_boo(normal);
        let mat = [];
        if (nm) {
            let mu = get_vec(at, []);
            let sig = get_mat(bt, [[]]);
            if (mu.length && sig.length && sig[0].length) mat = rand_bi_norm(mu, sig, n);
            else mat = rand_norm(a, b, n, m);
        }
        else {
            if (it) mat = rand_int(a, b, n, m);
            else mat = rand(a, b, n, m);
        }
        set_str(mat_to_str_line(mat, it ? 0 : 4), data);
    }
}

export function transpose_page(data = "@mat", out = "@mat") {
    let mat = str_to_mat_line(data);
    set_str(mat_to_str_line(transpose(mat)), out);
}

export function rand_page(output = "@output", pref = "") {
    let n = get_num(pref + "n", 1, false, true);
    let m = get_num(pref + "m", 1, false, true);
    let dist = get_str(pref + "dist", "", true);
    let x = [[0]];
    let sig = get_num(pref + "round", 4, false, true);
    let min = get_str(pref + "min", "", true);
    let max = get_str(pref + "max", "", true);
    let mu = get_num(pref + "mu", 0, false, true);
    let sigma = get_num(pref + "sigma", 1, false, true);
    if (dist == "Uniform") x = rand(get_num(min, 0), get_num(max, 1), n, m);
    else if (dist == "DUniform") x = rand_int(get_num(min, 0), get_num(max, 1), n, m);
    else if (dist == "Normal") x = rand_norm(mu, sigma, n, m);
    set_str(mat_to_str(x, sig, get_str(pref + "row", "\n", true), get_str(pref + "col", ",", true), "", "", "", ""), output);
}

export function stat_page(input = "@input", plot = "@plot", output = "@output", pref = "") {
    let x = str_to_str_mat(get_str(input), get_str(pref + "row", "\n", true), get_str(pref + "col", ",", true));
    let col = get_str(pref + "col_c", "", true);
    if (col != "") {
        let x0 = str_vec_to_vec(get_col(x, str_to_index(col)[0]));
        set_str(mean(x0), pref + "mean");
        set_str(median(x0), pref + "median");
        set_str(mode(x0), pref + "mode");
        let vr = variance(x0);
        set_str(vr, pref + "var");
        set_str(Math.sqrt(vr), pref + "std");
        let max = Math.max(...x0);
        let min = Math.min(...x0);
        set_str(max, pref + "max");
        set_str(min, pref + "min");
        let bin = get_num(pref + "bin", 0, false, true);
        let bins = get_str(pref + "bins", "", true);
        let cats = [];
        if (bins == "") {
            cats = seq(min, max, (max - min) / (bin <= 0 ? 10 : bin));
            bins = vec_to_str_line(round(cats, 4));
            set_str(bins, pref + "bins");
            set_str(cats.length - 1, pref + "bin");
        }
        else {
            cats = str_to_vec(bins);
            set_str(cats.length - 1, pref + "bin");
        }
        set_str(hist(x0, cats), pref + "hist");
    }
    let col1 = get_str(pref + "col_c1", "", true);
    let col2 = get_str(pref + "col_c2", "", true);
    if (col1 != "" && col2 != "") {
        let x1 = str_vec_to_vec(get_col(x, str_to_index(col1)[0]));
        let x2 = str_vec_to_vec(get_col(x, str_to_index(col2)[0]));
        set_str(cov(x1, x2), pref + "cov");
        set_str(corr(x1, x2), pref + "cor");
    }
    let cols = get_str(pref + "col_c3", "", true);
    if (cols != "") {
        let x0 = str_mat_to_mat(get_col(x, cols));
        set_str(cov(x0), pref + "cov" + "m");
        set_str(corr(x0), pref + "cor" + "m");
    }
    col = get_str(pref + "col_d", "", true);
    if (col != "") {
        let x0 = get_col(x, str_to_index(col)[0]);
        let bins = get_str(pref + "cat", "", true);
        let cats = trim(str_to_str_vec(bins));
        if (bins == "") {
            cats = sort(get_cat(x0));
            set_str(cats.join(", "), pref + "cat");
        }
        set_str(hist_str(x0, cats), pref + "freq");
        set_str(vec_to_str_line(index_of(cats, x0)), pref + "encode");
    }
    col1 = get_str(pref + "col_d1", "", true);
    col2 = get_str(pref + "col_d2", "", true);
    if (col1 != "" && col2 != "") {
        let x1 = get_col(x, str_to_index(col1)[0]);
        let x2 = get_col(x, str_to_index(col2)[0]);
        let b1 = get_str(pref + "cat1", "", true);
        let b2 = get_str(pref + "cat2", "", true);
        if (b2 == "") b2 = b1;
        let c1 = trim(str_to_str_vec(b1));
        let c2 = trim(str_to_str_vec(b2));
        if (b1 == "") {
            c1 = get_cat(x1);
            set_str(c1.join(", "), pref + "cat1");
        }
        if (b2 == "") {
            c2 = get_cat(x2);
            set_str(c2.join(", "), pref + "cat2");
        }
        set_str(mat_to_str_line(hist_switch(x1, x2, c1, c2)), pref + "switch");
        set_str(mat_to_str_line(col_bind(index_of(c1, x1), index_of(c2, x2))), pref + "pairs");
    }
    col1 = get_str(pref + "col_cd1", "", true);
    col2 = get_str(pref + "col_cd2", "", true);
    if (col1 != "" && col2 != "") {
        let x1 = str_vec_to_vec(get_col(x, str_to_index(col1)[0]));
        let x2 = get_col(x, str_to_index(col2)[0]);
        let bins = get_str(pref + "cat3", "", true);
        let cats = trim(str_to_str_vec(bins));
        if (bins == "") {
            cats = get_cat(x2);
            set_str(cats.join(", "), pref + "cat3");
        }
        let means = [];
        let vars = [];
        let mins = [];
        let maxes = [];
        for (let i = 0; i < cats.length; i++) {
            let list = get_row(x1, indices_of(x2, cats[i]));
            means.push(mean(list));
            vars.push(variance(list));
            mins.push(Math.min(...list));
            maxes.push(Math.max(...list));
        }
        set_str(vec_to_str_line(means), pref + "means");
        set_str(vec_to_str_line(vars), pref + "vars");
        set_str(vec_to_str_line(mins), pref + "mins");
        set_str(vec_to_str_line(maxes), pref + "maxes");
    }
    col = get_str(pref + "shuffle", "", true);
    if (col != "") {
        let n = get_num(col, x.length);
        if (n < 0) n = x.length;
        let lim = Math.min(x.length, n);
        let replace = get_boo(pref + "replace", false, true);
        let first = get_boo(pref + "first", false, true);
        let last = get_boo(pref + "last", false, true);
        let subset = [];
        if (first) subset = get_row(x, seq(0, lim - 1, 1));
        else if (last) subset = get_row(x, seq(x.length - lim, x.length - 1, 1));
        else if (replace) subset = rep(0, n).map(() => rand_elem(x));
        else subset = rand_subset(x, lim);
        set_str(mat_to_str_line(subset), pref + "subset");
    }
    col1 = get_str(pref + "col_j1", "", true);
    col2 = get_str(pref + "col_j2", "", true);
    if (col1 != "" && col2 != "") {
        let m1 = get_str(pref + "col_m1", "", true);
        let m2 = get_str(pref + "col_m2", "", true);
        let y = str_to_str_mat(get_str(pref + "aux", "", true), get_str(pref + "row", "\n", true), get_str(pref + "col", ",", true));
        let px = x;
        let py = get_col(y, col2);
        if (m1 != "" && m2 != "") {
            let c1 = get_num(m1, 0);
            let c2 = get_num(m2, 0);
            let my = get_col(y, c2);
            let mx = get_col(x, c1);
            let ind = index_of(mx, my);
            px = get_row(x, ind);
        }
        px = get_col(px, col1);
        set_str(mat_to_str_line(col_bind(py, px)), pref + "combine");
    }
}

export function convolution_page(xin = "x", fin = "f", out = "out") {
    let x = str_to_mat_line(get_str(xin, "", true));
    let f = str_to_mat_line(get_str(fin, "", true));
    set_str(mat_to_str_line(convolution(x, f)), out);
}

export function ml_init_page(canvas = "canvas") {
    let w = rand(-1, 1, 3);
    set_data("w", w);
    let objects = get_canvas_objects(canvas);
    let line = w_to_line(w, -1, -1, 1, 1);
    let bounds = to_bound(-1, 1, -1, 1);
    let canvas_bound = get_canvas_bounding_box(canvas);
    scale_bounding_box(line, bounds, canvas_bound);
    remove_object_by_type(objects, "line");
    objects.push(line);
    refresh_paint(canvas);
}

export function ml_train_page(canvas = "canvas") {
    let n = 10;
    let x = rand(-1, 1, n, 2);
    let w = rand(-1, 1, 1, 3);
    let y = xor_label(x, w);
    set_data("x", x);
    set_data("y", y);
    let points = mat_to_points(x, y, "x");
    console.log(points);
    let objects = get_canvas_objects(canvas);
    objects.push(...points);
    //for (let i = 0; i < w.length; i++) objects.push(w_to_line(w[i], -1, -1, 1, 1));
    //let ww = train_percept(x, y);
    //objects.push(w_to_line(ww, -1, -1, 1, 1));
    let bounds = to_bound(-1, 1, -1, 1);
    let canvas_bound = get_canvas_bounding_box(canvas);
    scale_bounding_box(objects, bounds, canvas_bound);
    two_paint(canvas, [], objects);
}

/**
 * Generic sum
 * @param {string} f Function of i
 * @param {string} i Variable name
 * @param {string} a From
 * @param {string} b To
 * @returns {any}
 */
export function gen_sum_page(f = "i", i = "i", a = "0", b = "10", out = "out") {
    let fun = get_str(f, "i");
    let name = get_str(i, "i");
    let from = get_num(a, 0);
    let tto = get_num(b, 10);
    let sum = 0;
    for (let i = from; i <= tto; i++) sum += math_eval_at(fun, name, i, 0);
    set_str(sum, out);
}

export function ml_update_page(canvas = "canvas") {
    let x = get_data("x");
    let y = get_data("y");
    let w = get_data("w");
    let i = rand_int(0, y.length - 1);
    w = update_percept(x, y, w, i);
    set_data("w", w);
    let objects = get_canvas_objects(canvas);
    highlight_point(objects, "x" + i);
    let line = w_to_line(w, -1, -1, 1, 1);
    let bounds = to_bound(-1, 1, -1, 1);
    let canvas_bound = get_canvas_bounding_box(canvas);
    scale_bounding_box(line, bounds, canvas_bound);
    remove_object_by_type(objects, "line");
    objects.push(line);
    refresh_paint(canvas);
}

// TODO this needs new name page functions are string-only
/**
 * Classify page
 * @param {string} data 
 * @param {string} predict 
 * @param {string} max_iter 
 * @param {string} alpha 
 * @param {function} update_one 
 * @param {function} update_all 
 * @param {function} classify_one 
 */
export function classify_page(data = "data", predict = "pred", max_iter = "1", alpha = "0.1", update_one = update_none, update_all = update_none, classify_one = classify_guess) {
    let obj = get_canvas_objects(data);
    let x = get_mat_from_objects(obj);
    let y = get_label_from_objects(obj);
    if (x.length > 1) {
        let model = get_object_by_type(obj, "model");
        let w = model.length > 0 ? model[0].w : {};
        let iter = get_num(max_iter, 1);
        let alp = get_num(alpha, 0.1);
        remove_object_by_type(obj, "rect");
        let ny = Math.max(...y) + 1;
        if (iter <= 1) {
            let i = rand_int(0, x.length - 1);
            w = update_one(x, y, { w: w, i: i, alpha: alp });
            let wheel = color_wheel(ny);
            let cc = 10;
            obj.push({ type: "rect", x0: x[i][0] - cc, y0: x[i][1] - cc, x1: x[i][0] + cc, y1: x[i][1] + cc, col: wheel[y[i]] });
        }
        else w = update_all(x, y, { alpha: alp, initial: w, max_iter: iter, scale: true });
        if (model.length > 0) model[0].w = w;
        else obj.push({ type: "model", w: w });
        let bounds = get_canvas_bounding_box(data);
        let grid = double_seq(bounds.min_x, bounds.max_x, 0, 100, bounds.min_y, bounds.max_y, 0, 100);
        let y_hat = transpose_flip_y(classify_mat(grid, w, classify_one));
        let objects = [{ type: "grid", cts: false, fill: color_wheel(ny), mat: y_hat, x0: bounds.min_x, y0: bounds.min_y, x1: bounds.max_x, y1: bounds.max_y, border: false }];
        two_paint(predict, objects);
    }
}

export function percept_page(data = "data", predict = "pred", max_iter = "1", alpha = "0.1") {
    classify_page(data, predict, max_iter, alpha, update_percept, train_percept, classify_percept);
}

export function logistic_page(data = "data", predict = "pred", max_iter = "1", alpha = "0.1") {
    classify_page(data, predict, max_iter, alpha, update_logistic, train_logistic, classify_logistic);
}

export function knn_page(data = "data", predict = "pred") {
    let obj = get_canvas_objects(data);
    let x = get_mat_from_objects(obj);
    let y = get_label_from_objects(obj);
    if (x.length > 1) {
        let w = train_knn(x, y, 1);
        let bounds = get_canvas_bounding_box(data);
        let grid = double_seq(bounds.min_x, bounds.max_x, 0, 100, bounds.min_y, bounds.max_y, 0, 100);
        let y_hat = transpose_flip_y(classify_mat(grid, w, classify_knn));
        let objects = [{ type: "grid", cts: false, fill: color_wheel(3), mat: y_hat, x0: bounds.min_x, y0: bounds.min_y, x1: bounds.max_x, y1: bounds.max_y, border: false }];
        two_paint(predict, objects);
    }
}

export function mc_grade_page() {
    let csv = csv_to_str_mat("@ans");
    let rq = get_num("@qs", 0);
    let ra = get_num("@as", rq + 1);
    let rc = get_num("@cs", ra + 1);
    let rs = get_num("@start", rc + 1);
    let ci = get_num("@id", 0);
    let cs = get_num("@next", ci + 1);
    let nr = csv.length - rs;
    let nc = csv[0].length - cs;
    let ca = "";
    let cq = "";
    let cc = "";
    let ij = "";
    let tc = [];
    let tg = 0;
    let ot = "";
    for (let j = 0; j < nc; j++) {
        if (!csv[ra][cs + j]) {
            tc = [];
            for (let i = 0; i < nr; i++) {
                if (csv[rs + i][cs + j]) tc.push(csv[rs + i][cs + j].trim().toLowerCase());
            }
            csv[ra][cs + j] = tc.length ? mode(tc) : "-";
        }
    }
    for (let i = 0; i < nr; i++) {
        tc = [];
        tg = 0;
        for (let j = 0; j < nc; j++) {
            ij = csv[rs + i][cs + j] ? csv[rs + i][cs + j].trim().toLowerCase() : "";
            ca = csv[ra][cs + j].trim().toLowerCase();
            cq = (csv[rq][cs + j] ? csv[rq][cs + j].trim() : "") || "Q" + (j + 1);
            cc = (csv[rc][cs + j] ? csv[rc][cs + j].trim() : "") || "Your answer is " + ij + ", and the correct answer is " + ca;
            if (ij == "") tc.push(cq + ": No answer");
            else if (ij == ca) tg++;
            else tc.push(cq + ": " + cc);
        }
        ot += (csv[rs + i][ci] || "") + "\t" + round(Math.ceil(tg / nc * 30) / 2, 1) + "\tYour score is " + tg + " out of " + nc + "; " + tc.join("; ") + "\n";
    }
    console.log(ot);
    set_str(ot, "@out");
}

export function midterm_load_and_grade_page() {
    let files = "@loadings";
    let file = "@loading";
    let list = "";
    let output = "";
    let all = get_str(files, "").split("$$$$$");
    if (all.length > 0) set_str(get_num("" + all[0].charAt(0), 0), "@version");
    for (let student in all) {
        set_str("", "@id");
        set_str(all[student], file);
        let grad = midterm_load_and_grade_single_page();
        if (grad.length) {
            if (grad.length > 10) {
                let id = grad.splice(grad.length - 2, 2);
                output += id[1] + "\t" + id[0] + "\n";
            }
            list += grad.join(",") + "\n";
        }
    }
    set_str(list.trim(), "@list");
    set_str(output, "@output");
}

export function midterm_load_and_grade_single_page() {
    return [];
}

export function filter_and_combine_page(field = "grades", out = "out", version = "", from = "", tto = "") {
    let input = get_str(field, "", true);
    let grades = csv_to_str_mat(input);
    let v = get_str(version, "");
    let ic = index_of(grades[0], "id");
    let it = index_of(grades[0], "n");
    let fr = get_num(from, 1);
    let to = get_num(tto, 1);
    let is = index_of(grades[0], "g" + fr);
    let ie = to > fr ? index_of(grades[0], "g" + to) : index_of(grades[0], "g") - 1;
    let names = get_unique(get_col(grades, ic));
    let m = ie - is + 1;
    let g = rep(-1, names.length, m);
    for (let i = 0; i < grades.length; i++) {
        if (grades[i][it] == v && grades[i][ic].trim() != "test") {
            let index = index_of(names, grades[i][ic]);
            for (let j = 0; j < m; j++) g[index][j] = Math.max(g[index][j], get_num(grades[i][j + is], 0, false));
        }
    }
    g = g.filter(gi => (gi[0] >= 0));
    let ix = 100;
    let sum = row_sum(g);
    let mx = Math.max(...sum);
    sum = sum.map(s => s / mx * ix);
    let result = [seq(1, m, 1), max_by_col(g), prb(g), rpb(g)];
    let title = ["Q", "MAX", "PROB", "R" + "PBI"];
    let txt = mat_to_str_line(result, 2, "\t");
    let sep = txt.split("\n").map((ti, i) => title[i] + " ;; " + ti);
    txt = sep.join("\n").replace(/\t/g, " ;; ").replace(/.00/g, "");
    txt = "Mean = " + round(mean(sum), 2) + "%, St" + "dev = " + round(Math.sqrt(variance(sum)), 2) + "\n-----\n" + txt + "\n=====\n";
    set_str(txt, out);
}

export function grade_sort_page() {

}

export function starts_with_number(str = "", check = "") {
    return starts_with(str, seq(0, 9, 1).map(i => check + i));
}

export function sheet_grade(canvas = [[""]], file = [[""]], matching = "M", point = "1", div = "2", overflow = "CP", start = "9") {
    let match = get_str(matching);
    let points = get_num(point);
    let over = get_str(overflow);
    let begin = get_num(start);
    let id = search_by_id("SIS Login ID", canvas[0], -1);
    let look = search_by_id("id", file[0], -1);
    let n = search_by_id("n", file[0], -1);
    let g = search_by_id("g", file[0], -1);
    let max = {};
    let name = "";
    let index = "";
    let mapped = 0;
    let col = -1;
    let row = -1;
    let pt = 0;
    let old = 0;
    let rd = get_num(div, 2);
    for (let i = 1; i < file.length; i++) {
        name = file[i][look];
        index = file[i][n];
        if (!max[index]) max[index] = get_num(file[i][g]);
        max[index] = Math.max(max[index], get_num(file[i][g]));
    }
    for (let i = 1; i < file.length; i++) {
        name = file[i][look];
        index = file[i][n];
        if (get_num(index) > begin) col = search_by_id(over + (get_num(index) - begin), canvas[0], -1, " ");
        else col = search_by_id(match + index, canvas[0], -1, " ");
        row = search_by_id(name, canvas, id, "@", ";");
        pt = get_num(file[i][g]) / max[index] * points;
        pt = Math.ceil(pt * rd) / rd;
        if (col < 0) console.log("column " + match + index + " not found.");
        if (row < 0) console.log("row " + name + " not found.");
        if (row >= 0) {
            old = Number(canvas[row][col]);
            if (old >= 0 && old < pt) canvas[row][col] = String(round(pt, 1));
        }
    }
}

export function quiz_grade(canvas = [[""]], file = [[""]], regrade = [[""]], matching = "Q", point = "1") {
    let match = get_str(matching);
    let points = get_num(point);
    let id = search_by_id("SIS Login ID", canvas[0], -1);
    let look = search_by_id("Email", file[0], -1);
    let also = search_by_id("Student ID", file[0], -1);
    let check = search_by_id("?", regrade[0], -1, "@");
    let which = search_by_id(match, regrade[0], -1, " ");
    let max = 0;
    let name = "";
    let quiz = "";
    let col = -1;
    let row = -1;
    let pt = 0;
    let old = 0;
    if (file.length) {
        for (let i = 0; i < file[0].length; i++) {
            if (starts_with_number(file[0][i], match)) {
                max = 0;
                for (let j = 1; j < file.length; j++) max = Math.max(max, get_num(file[j][i]));
                for (let j = 1; j < file.length; j++) {
                    name = file[j][look];
                    quiz = file[0][i];
                    row = search_by_id(name, canvas, id, "@", ";");
                    if (row < 0) {
                        name = file[j][also];
                        row = search_by_id(name, canvas, id, "@", ";");
                    }
                    col = search_by_id(quiz, canvas[0], -1, " ");
                    pt = get_num(file[j][i]) / max * points;
                    pt = (points <= 1 ? Math.ceil(pt * 2) / 2 : Math.ceil(pt));
                    if (col < 0) console.log("column " + quiz + " not found.");
                    if (row < 0) console.log("row " + name + " not found.");
                    if (row >= 0) {
                        old = Number(canvas[row][col]);
                        if (old >= 0 && old <= pt) canvas[row][col] = String(round(pt, 1));
                    }
                }
            }
        }
    }
    if (regrade.length) {
        for (let i = 1; i < regrade.length; i++) {
            name = regrade[i][check];
            quiz = regrade[i][which];
            row = search_by_id(name, canvas, id, "@", ";");
            col = search_by_id(match + quiz, canvas[0], -1, " ");
            if (col < 0) console.log("column " + quiz + " not found.");
            if (row < 0) console.log("row " + name + " not found.");
            if (row >= 0) canvas[row][col] = String(points);
        }
    }
}

export function post_grade(canvas = [[""]], file = [[""]], match = "D", points = 0.5, m1 = 1, m2 = 2) {
    let id = search_by_id("SIS Login ID", canvas[0], -1);
    let look = search_by_id("emails", file[0], -1);
    let g1 = search_by_id("followups", file[0], -1);
    let g2 = search_by_id("instructor good question", file[0], -1);
    let name = "";
    let quiz = "";
    let col = -1;
    let row = -1;
    let p1 = 0;
    let p2 = 0;
    let pt = 0;
    for (let i = 1; i < file.length; i++) {
        name = file[i][look];
        p1 = Math.min(get_num(file[i][g1], 0), m1);
        p2 = Math.min(get_num(file[i][g2], 0), m2);
        pt = 0.5 * Math.ceil(p1 + p2);
        row = search_by_id(name, canvas, id, "@", ";");
        col = search_by_id(match, canvas[0], -1, " ");
        if (col < 0) console.log("column " + match + " not found.");
        if (row < 0) console.log("row " + name + " not found.");
        if (row >= 0) canvas[row][col] = String(pt);
    }
}

export function summary_grade(canvas = [[""]], list = ["P", "XM", "XF", "Q", "D", "M"], count = [6, 2, 2, 24, 12, 12], rec = x => x) {
    let col = -1;
    let col_total = -1;
    let sum = -1;
    let cols = [];
    let sums = [];
    for (let i = 2; i < canvas.length; i++) {
        cols = [];
        sums = [];
        for (let j = 0; j < list.length; j++) {
            col_total = search_by_id(list[j], canvas[0], -1, " ");
            cols.push(col_total);
            sum = 0;
            for (let k = 1; k <= count[j]; k++) {
                col = search_by_id(list[j] + k, canvas[0], -1, " ")
                sum += get_num(canvas[i][col], 0);
            }
            sums.push(sum);
        }
        rec(sums);
        for (let j = 0; j < list.length; j++) canvas[i][cols[j]] = "" + sums[j];
    }
}

export function quiz_all_grade(canvas = [[""]], top = [[""]], sheet = [[""]], name_c = "Quiz", name_t = "Lecture ", points = 0.5, detail = "") {
    if (canvas.length > 0) {
        let max = 30;
        let id_c = search_by_id("SIS Login ID", canvas[0], -1);
        let out_c = search_by_id("TopHat", canvas[0], -1, " ");
        let details = "Email" + str_seq(1, max, 1, "\tL").join("");
        for (let i = 2; i < canvas.length; i++) {
            let id = canvas[i][id_c];
            let grade = rep(0, max);
            if (top.length > 0) {
                let lec_t = 1;
                let pt_t = search_by_id(name_t + lec_t, top[0], -1);
                let id1_t = search_by_id("Email", top[0], -1);
                let id2_t = search_by_id("Student ID", top[0], -1);
                let row = search_by_id(id, top, id1_t, "@");
                if (row < 0) row = search_by_id(id, top, id2_t, "@");
                if (row >= 0) {
                    while (pt_t >= 0) {
                        grade[lec_t - 1] = get_num(top[row][pt_t], 0) > 0 ? points : 0;
                        lec_t++;
                        pt_t = search_by_id(name_t + lec_t, top[0], -1);
                    }
                }
            }
            if (sheet.length > 0) {
                let pt_s = search_by_id(name_t.trim(), sheet[0], -1);
                for (let j = 1; j < sheet.length; j++) {
                    let col = search_by_id(id, sheet[j], -1, "@");
                    if (col >= 0) {
                        let lec_s = get_num(sheet[j][pt_s]);
                        grade[lec_s - 1] = points;
                    }
                    if (sheet[j][2].trim() == "all" || sheet[j][3].trim() == "all") {
                        let lec_s = get_num(sheet[j][pt_s]);
                        grade[lec_s - 1] = points;
                    }
                }
            }
            if (detail && id && id.indexOf("@") > 0) details += "\n" + id + "\t" + grade.join("\t");
            let sum = vec_sum(grade);
            if (sum >= get_num(canvas[i][out_c], 0)) canvas[i][out_c] = String(sum);
        }
        if (detail) set_str(details.trim(), detail);
    }
}

export function quiz_one_grade(canvas = [[""]], top = [[""]], sheet = [[""]], name_c = "HW", hw = 1, points = 100) {
    if (canvas.length > 0) {
        let id_c = search_by_id("SIS Login ID", canvas[0], -1);
        let sid_c = search_by_id("SIS User ID", canvas[0], -1);
        let out_c = search_by_id("HW" + hw, canvas[0], -1, ":");
        for (let i = 2; i < canvas.length; i++) {
            let id = canvas[i][id_c];
            let sid = canvas[i][sid_c];
            let grade = 0;
            if (top.length > 0) {
                let pt_t = search_by_id("Total Score", top[0], -1);
                let id_t = search_by_id("Email", top[0], -1);
                let row = search_by_id(id, top, id_t, "@");
                if (row < 0) {
                    let sid_t = search_by_id("SID", top[0], -1);
                    row = search_by_id(sid, top, sid_t);
                }
                if (top[row] && top[row][pt_t]) grade = Number(top[row][pt_t]);
            }
            if (sheet.length > 0) {
                let hw_s = search_by_id("Homework", sheet[0], -1);
                let id_s = search_by_id("Student WiscID", sheet[0], -1);
                let pt_s = search_by_id("Updated Points", sheet[0], -1);
                for (let j = 1; j < sheet.length; j++) {
                    if (sheet[j][hw_s] == "HW" + hw && starts_with(id, sheet[j][id_s], true)) grade = get_num(sheet[j][pt_s], 0);
                }
            }
            if (grade < 0) canvas[i][out_c] = "0";
            else if (grade >= get_num(canvas[i][out_c], 0)) canvas[i][out_c] = String(grade);
        }
    }
}

export function quiz_grade_page() {
    let canvas = csv_to_str_mat(get_str("@canvas"));
    let quiz = csv_to_str_mat(get_str("@top_hat"));
    let form = csv_to_str_mat(get_str("@top_form"));
    let sheet = csv_to_str_mat(get_str("@submit"));
    let exam = csv_to_str_mat(get_str("@exam_submit"));
    quiz_grade(canvas, quiz, form, "@top_col", "@top_point");
    sheet_grade(canvas, sheet, "@sub_col", "@sub_point", "1", "@over_col", "@sub_total");
    sheet_grade(canvas, exam, "@exam_col", "@exam_point", "2");
    set_str(mat_to_csv(canvas), "new_file");
}

export function load_grade_page(file = "@loading", out = "@list") {
    let ans = csv_to_str_mat(get_str(file).trim());
    let result = "";
    for (let i = 1; i < ans.length; i++) {
        let list = ans[i];
        let id = list[1].trim();
        let name = list[2].trim();
        set_str(id.split(";")[0], "id");
        console.log(id, name);
        if (get_global("exams", name)) {
            get_global("exams", name)();
            let points = get_global("points", name);
            for (let j = 1; j <= points.length; j++) {
                set_str(points[j - 1], "total_" + j);
                load_ans(String(j), list[j + 2]);
            }
            let grades = grade();
            if (id == "test") {
                for (let i = 0; i < points.length; i++) grades[i] = points[i];
                grades[grades.length - 1] = vec_sum(points);
            }
            result += grades.join("\t") + "\n";
        }
        else result += "\n";
    }
    set_str(result, out);
}

/**
 * Increment by 1
 * @param {string} field Field
 * @param {string} by Increase by
 * @param {string} check Whether it's a checkbox
 */
export function incr_page(field = "", by = "1", check = "") {
    let cur = get_num(field_name(field));
    let incr = get_num(by);
    set_str(cur + incr, field_name(field));
    if (check != "" && cur + incr > 0) set_boo(check, true);
    else if (check != "") set_boo(check, false);
}

/**
 * Decrement by 1
 * @param {string} field Field
 * @param {string} by Increase by
 * @param {string} check Whether it's a checkbox
 */
export function decr_page(field = "", by = "1", check = "") {
    let incr = get_num(by);
    incr_page(field, "" + (-incr), check);
}

export function to_soc_page(field = "in", out = "out", min = "min", max = "max", list = "list", mean = "mean") {
    let lines = get_str(field, "", true).trim().split("\n");
    let mn = get_num(min, 0, false, true);
    let mx = get_num(max, 100, false, true);
    let ls = (get_str(list, "", true) || "A,B,C,D,E").split(",");
    let x = 0;
    let sum = 0;
    let n = 0;
    let bins = rep(0, mx - mn + 1);
    let counts = rep(0, ls.length);
    let tt = 0;
    for (let line of lines) {
        for (let i = 0; i < ls.length; i++) {
            if (line.trim().includes(ls[i])) {
                counts[i]++;
                tt++;
            }
        }
        x = Math.round(get_num(line, mn - 1, false, false));
        if (x >= mn && x <= mx) {
            bins[x - mn]++;
            sum += x;
            n++;
        }
    }
    if (tt > n) set_str(vec_to_str_line(ls) + "\n" + vec_to_str_line(counts), out);
    else set_str(vec_to_str_line(seq(mn, mx, 1)) + "\n" + vec_to_str_line(bins), out);
    set_str(round(sum / n, 2), mean);
}

export function is_tex_move(item = "") {
    if (item.startsWith("@@") && item.trim().indexOf(" ") >= 0) return true;
    return false;
}

export function is_tex_title(item = "") {
    if (starts_with(item, "$$")) return true;
    return false;
}

export function tex_title_parse(item = "", sec = [1, 1]) {
    let tx = "";
    if (starts_with(item, "$$$")) {
        tx = "##" + sec[0] + item.substring(3);
        sec[0] = sec[0] + 1;
        sec[1] = 1;
    }
    else if (starts_with(item, "$$")) {
        tx = "#" + sec[0] + "." + sec[1] + item.substring(2);
        sec[1] = sec[1] + 1;
    }
    return tx;
}

export function is_tex_info(item = "") {
    if (starts_with(item, ["[", "("]) || item.includes("eq:")) return true;
    return false;
}

export function tex_info_parse(item = "") {
    if (item.startsWith("[")) {
        let ind = item.indexOf("]");
        let col = item.indexOf(":");
        let name = item.substring(col < ind ? col + 1 : 1, ind);
        let brk = item.indexOf("(");
        let des = "";
        if (brk < ind + 3) {
            let bkr = item.indexOf(")");
            des = item.substring(1, ind) + " " + item.substring(brk, bkr + 1);
        }
        else {
            des = item.substring(1, ind) + " ";
            let list = item.substring(ind + 1).trim().split(" ");
            for (let i = 0; i < 10; i++) des += list[i] + " ";
        }
        if (name.startsWith("pf")) return [{ w: name, d: "pf:" + name, m: 0, n: 0 }];
        else return [{ w: name, d: des, m: 1, n: 0 }];
    }
    else if (item.startsWith("(")) {
        let ind = item.indexOf(")");
        return [{ w: item.substring(1, ind), d: "", m: 0, n: 0 }];
    }
    else if (item.includes("eq:")) {
        let ind = item.lastIndexOf(" ");
        let col = item.lastIndexOf("eq:");
        if (col > ind) return [{ w: item.substring(col + 4), d: item.substring(col) + " " + item.substring(0, col - 1), m: 0, n: 0 }];
        else return [];
    }
    return [];
}

export function is_tex_def(item = "") {
    if (item.startsWith("@@@") && item.trim().indexOf(" ") >= 0) return true;
    return false;
}

export function tex_def_parse(item = "") {
    let word = "";
    let def = "";
    let space = item.indexOf(" ");
    let out = [];
    if (space >= 0) {
        word = item.substring(0, space);
        def = item.substring(space + 1);
        if (word.includes(";;")) {
            let words = word.split(";;");
            for (let w of words) out.push(...tex_def_parse(w + " " + def));
            word = "";
        }
        else if (word.includes("#")) {
            let words = word.split("#");
            if (words.length == 2) {
                let lu = words[1].split("-");
                for (let i = Number(lu[0]); i <= Number(lu[1]); i++) out.push(...tex_def_parse(words[0] + i + " " + def));
            }
            else if (words.length == 3) {
                let lu = words[1].split("-");
                let ab = words[2].split("-");
                for (let i = Number(lu[0]); i <= Number(lu[1]); i++) {
                    for (let j = Number(ab[0]); j <= Number(ab[1]); j++) out.push(...tex_def_parse(words[0] + i + "" + j + " " + def));
                }
            }
            word = "";
        }
        else if (word.includes("a-z")) {
            for (let i = 'a'.charCodeAt(0); i < 'z'.charCodeAt(0); i++) out.push(...tex_def_parse(item.replace("a-z", String.fromCharCode(i))));
            word = "";
        }
        else if (word.includes("A-Z")) {
            for (let i = 'A'.charCodeAt(0); i < 'Z'.charCodeAt(0); i++) out.push(...tex_def_parse(item.replace("A-Z", String.fromCharCode(i))));
            word = "";
        }
        else if (word.startsWith("!!")) out.push(...tex_def_parse(word.substring(2)));
    }
    else {
        word = item;
        def = "";
    }
    if (word.length > 1) out.push({ w: replace(word, "\\", "\\\\"), d: replace(def, "\\", "\\\\"), m: 1, n: 0 });
    return out;
}

export function tom_grade_page(field = "in", book = "@book", name = "@name", type = "html") {
    let lines = get_str(field, "").trim().split("\n");
    let wb = get_num(book, 1);
    let text = "";
    if (type == "html") text = `<html>
<body>
    <label for="name">Wisc ID</label>: <input id="name" type="text" placeholder="email without @wisc.edu"><br> 
    <label for="git">GitHub ID</label>: <input id="git" placeholder="github id"><br> 
    `;
    else if (type == "txt") text = "Wisc ID:\nGitHub ID:\n\n";
    let i = 0;
    let value = "";
    let box = "";
    let desc = "";
    let prev = "";
    let start = false
    for (let line of lines) {
        if (start && line.includes("number = ")) break;
        if (line.includes("number = " + wb)) start = true;
        if (start && line.trim().startsWith("{")) {
            i++;
            value = read_param(line, "points");
            box = read_param(line, "box");
            desc = read_param(line, "desc");
            if (type == "html") text += "\t" + (prev == box ? "" : "<hr>") + "<input type=\"checkbox\" id=\"c" + i + "\" value=\"" + value + "\"> (" + value + ") <label id=\"l" + i + "\" for=\"c" + i + "\">" + desc + " [" + box + "]</label>: <textarea id=\"t" + i + "\" placeholder=\"add notes here\"></textarea><br>\n";
            else if (type == "txt") text += "[ ] " + desc + " [" + box + "]: \n";
            prev = box;
        }
    }
    if (type == "html") text += `   <hr><p id="workbook">` + get_str(name) + `-workbook.txt</p>
    <textarea id="area" placeholder="click the 'Generate' button to create the text file, then 'Download' to download the content of this text area." rows="6" cols="60"></textarea><br>
    <button onclick="grade()">Generate</button>
    <button onclick="copy()">Copy</button>
    <button onclick="download()">Download</button>
    For grader: <button onclick="grader()">-</button>
    <script type="module">
        import { grade, copy, download, load, grader } from "../libs/CS559/gradeWorkbook.js";
        window.grade = grade;
        window.copy = copy;
        window.download = download;
        window.grader = grader;
        load();
    </script>
</body>`;
    download_file(text, get_str(name) + "-workbook." + type, "");
    set_str(wb + 1, book);
    set_str(pad_str(wb < 10 ? String(wb + 1) : "p" + String(wb - 9), 2, true, true, "0"), name);
}

export function git_list_page(field = "in", out = "out", late = "") {
    let git = [];
    if (late != "") {
        let index = get_num(late, 0, false, true);
        let wb = 0;
        let lines = csv_to_str_mat(get_str(field, "", true));
        for (let i = 1; i < lines.length; i++) {
            wb = Number(lines[i][2].split(" ")[1].trim());
            if (lines[i][2].startsWith("P")) wb += 10;
            if (index == wb && !lines[i][7]) git.push(lines[i][4]);
        }
    }
    else {
        let files = replace(get_str(field + "_name", "", true), "LATE_", "").split("\t");
        let nums = [];
        let file = [];
        for (let f of files) {
            file = f.split("_");
            if (file.length > 2) nums.push(file[1]);
            else nums.push("");
        }
        let cur = 0;
        let git_out = [];
        let num_out = [];
        let id_out = [];
        let lines = get_str(field, "", true).split("\n");
        let gi = "";
        let id = "";
        for (let li of lines) {
            if (li.trim().startsWith("-----")) {
                cur++;
                id = "";
            }
            if (li.trim().startsWith("Wisc ID")) {
                id = li.substring(li.indexOf(":") + 1).trim();
                if (id.includes(" ")) id = id.split(" ")[0];
                if (id.includes("@")) id = id.split("@")[0];
            }
            if (li.trim().startsWith("GitHub ID")) {
                gi = li.substring(li.indexOf(":") + 1).trim();
                console.log(gi);
                if (gi && !gi.includes(" ") && !gi.includes("@")) {
                    if (cur < nums.length) {
                        git_out.push(gi);
                        id_out.push(id);
                        num_out.push(nums[cur]);
                    }
                    git.push(gi);
                }
            }
        }
        set_str(git_out.join("\n"), "gi_list");
        set_str(id_out.join("\n"), "id_list");
        set_str(num_out.join("\n"), "num_list");

    }
    set_str(git.map(g => "\"" + g + "\"").join(", "), out);
}

export function to_dictionary_page(field = "in", out = "out") {
    let lines = get_str(field, "").trim().split("\n");
    let text = "const tex = [";
    for (let li of lines) text += tex_def_parse(li).map(it => "\n{w: \"" + it.w + "\", d: \"" + it.d + "\", n: 0},").join("");
    text += "\n];";
    set_str(text, out);
}

export function to_global_page(field = "in", out = "out", list = "list") {
    let lines = get_str(field, "").trim().split("\n");
    let left = 0;
    let mid = 0;
    let right = 0;
    for (let li in lines) {
        if (lines[li].trim().startsWith("\\global")) {
            left = lines[li].indexOf("def\\");
            mid = lines[li].indexOf("{");
            right = lines[li].lastIndexOf("}");
            lines[li] = "@@@" + lines[li].substring(left + 4, mid).trim() + " " + lines[li].substring(mid + 1, right);
        }
    }
    lines.sort();
    let text = "";
    let lis = [];
    let name = "";
    let assign = "";
    let space = 0;
    for (let line of lines) {
        if (starts_with(line, "@@@")) {
            space = line.indexOf(" ");
            if (space > 0) {
                name = line.substring(3, space);
                assign = line.substring(space).trim();
            }
            text += "\\global\\long\\def\\" + name + "{" + assign + "}\n";
            lis.push(name);
        }
    }
    set_str(text.trim(), out);
    set_str(" @@@" + lis.join(";;") + " \\$", list);
}

export function to_exam_page(field = "in", out = "out", left = "", right = "") {
    let lines = get_str(field, "", true).trim().split("\n");
    let result = "";
    let prefix = get_str(left);
    let index = get_boo(right);
    for (let line of lines) {
        let q = substring_between(substring_between(line, "@@", "{"), "", "-", true, true);
        let i = get_num(substring_between(line, ":", ")"), -1);
        let p = line.includes("////") ? substring_between(line, "////") : "";
        if (index) result += prefix + "q_" + q + "(gen, \"" + i + "\", id" + (p ? ", " + p : "") + ");\n";
        else result += prefix + "q_" + q + "(gen, x[" + (i - 1) + "], id" + (p ? ", " + p : "") + ");\n";
    }
    set_str(result, out);
}

export function list_exam_questions_page(input = "", output = "") {
    let list = get_str(input, "", true).split("\n");
    let out = "";
    let start = "export function";
    let left = "(";
    let mid = "\"rand\"";
    let right = ")";
    let param = [];
    let miss = 3;
    let min = 1;
    let c = min;
    let max = 50;
    let at = "@@";
    let filler = "empty_t";
    let pre = "{CS540Q}(*q:";
    let post = ") ////";
    for (let li of list) {
        if (starts_with(li, start)) {
            out += at + li.substring(start.length + miss, li.indexOf(left)) + pre + c + post;
            param = li.substring(li.indexOf(mid) + mid.length, li.lastIndexOf(right)).split("=");
            for (let i = 1; i < param.length - 1; i++) out += param[i].substring(0, param[i].lastIndexOf(",")).trim() + ", ";
            out += param[param.length - 1].trim() + "\n";
            c++;
        }
    }
    for (let i = c; i <= max; i++) out += at + filler + pre + i + post + "\n";
    set_str(out.trim(), output);
}

export function bib_fix_page(input = "@input", out = "@output") {
    let text = get_str(input, "", true).split("\n");
    let list = [];
    let full = "";
    let name = "";
    let label = "";
    for (let tx of text) {
        if (tx.trim() != "") full += tx + "\n";
        if (tx.trim().startsWith("@")) name = substring_between(tx, "{", ",");
        else if (tx.trim().startsWith("author")) label = substring_between(tx, "{", "}").split("and").map(si => si.trim().charAt(0).toUpperCase()).join("");
        else if (tx.trim().startsWith("year")) label += substring_between(tx, "{", "}");
        else if (tx.trim() == "}") list.push({ text: full, id: name, tex: label });
    }
    list.sort((a, b) => (a.id < b.id ? -1 : (a.id > b.id ? 1 : 0)));
    let sorted = "";
    let bib = "";
    for (let li of list) {
        sorted += li.text + "\n\n";
        bib += "@@[" + li.tex + "] " + li.id + "\n";
    }
    console.log(sorted, bib);
    set_str(sorted, input);
    set_str(bib, out);
}

export function split_fields_page(x, y) {

}

export function grade_set_up_page() {
    let fields = grade_get_fields();
    let locked = get_boo(fields.set_up);
    if (!locked) {
        let names_str = get_str(fields.names);
        if (names_str.trim() == "") {
            split_fields_page(fields.inputs, fields.names + "," + fields.schemes + "," + fields.choices);
            names_str = get_str(fields.names);
        }
        let names = str_to_str_mat_line(names_str);
        names = names.filter(ni => ni[0].startsWith("\""));
        names = get_col(names, [0, 1, 2, 3, 4]);
        let centers = [];
        let tag = "";
        let sep = "\t";
        for (let i = 0; i < names.length; i++) {
            tag = names[i][0].trim().replace("\"", "") + ", " + names[i][1].trim().replace("\"", "");
            tag += sep + names[i][2];
            tag += sep + names[i][3];
            tag += sep + names[i][4];
            centers.push(tag);
        }
        set_global("grade", "prefix", centers);
        for (let i = 0; i < names.length; i++) {
            for (let j = 0; j < 5; j++)
                names[i][j] = names[i][j].toLowerCase().replace("\"", "").trim();
        }
        let schemes_list = str_to_str_vec(get_str(fields.schemes), "##");
        let q_list = [];
        let unique_q_list = [];
        let def_n = -1;
        schemes_list[schemes_list.length - 1] += "\n";
        for (let s of schemes_list) {
            let ind = s.indexOf("\n");
            if (ind >= 0) {
                let name = s.substring(0, ind).toLowerCase().trim();
                q_list.push(name);
                let unique_name = grade_scheme_name(name);
                if (!unique_q_list.includes(unique_name)) {
                    let scheme = str_to_str_mat_line(s.substring(ind).trim());
                    for (let si of scheme) {
                        let remaining = si.splice(3).join(",");
                        if (remaining.trim() != "") si[2] += "," + remaining;
                    }
                    scheme = scheme.map(si => si.map(sij => sij.trim()));
                    if (def_n <= 0) def_n = scheme.length;
                    set_global("grade", unique_name, scheme);
                    unique_q_list.push(unique_name);
                }
            }
        }
        set_global("grade", "questions", q_list);
        set_global("grade", "names", names);
        let name_search = get_elem("name");
        let question_search = get_elem("question");
        if (name_search) name_search.oninput = grade_search_name_page;
        if (question_search) question_search.oninput = grade_search_question_page;
        if (!get_global("grade", "choices")) {
            set_global("grade", "grades", rep(0, names.length, q_list.length));
            set_global("grade", "choices", rep(-1, names.length, q_list.length, 1));
            set_global("grade", "comments", rep(0, names.length, q_list.length, 0));
        }
        let choices = get_str(fields.choices);
        if (choices.trim() != "") {
            let lines = choices.split("\n\\\\\n");
            let mat = str_to_str_mat_line(lines[0]);
            let new_mat = rep(-1, names.length, q_list.length, 1);
            copy_to(mat.map(mi => mi.map(mij => str_to_vec(mij, false, ";"))), new_mat);
            set_global("grade", "choices", new_mat);
            if (lines.length > 1) {
                mat = str_to_str_mat_line(lines[1], ",,");
                new_mat = rep(0, names.length, q_list.length, 0);
                copy_to(mat.map(mi => mi.map(mij => str_to_str_vec(mij, ";;"))), new_mat);
                set_global("grade", "comments", new_mat);
            }
        }
        if (def_n > 1) set_str("1:" + def_n, fields.default[0]);
        set_str("1", fields.from_q);
        set_str("" + q_list.length, fields.to_q);
        set_str("1", fields.set_name);
        set_boo(fields.set_up, true);
        grade_search_name_page();
        grade_search_question_page();
    }
}

export function grade_display_student(cn = -1, cq = -1) {
    let fields = grade_get_fields();
    let choices = get_global("grade", "choices");
    let comments = get_global("grade", "comments");
    let cur = 0;
    let com = "";
    for (let i = 1; i <= fields.total; i++) {
        set_boo(fields.c + i, false);
        set_str(rep("??", count_substring(get_str(fields.m + i), "??")).join(""), fields.p + i);
        set_str("", fields.r + i);
    }
    for (let c in choices[cn][cq]) {
        if (choices[cn][cq][c] >= 0) {
            cur = Number(choices[cn][cq][c]) + 1;
            set_boo(fields.c + cur, true);
            incr_page(fields.r + cur, 1);
            com = get_ijk(comments, cn, cq, c, "");
            set_str(rep("??", Math.max(count_substring(get_str(fields.m + cur), "??") - count_substring(com, "??"), 0)).join("") + com, fields.p + cur);
        }
    }
}

export function grade_search_name_page() {
    let fields = grade_get_fields();
    let naming = get_str(fields.ind_name);
    let name_col = [0];
    if (naming.includes(",")) name_col = str_to_vec(naming, false);
    else name_col = [Number(naming)];
    let name = get_str(fields.set_name);
    let names = get_global("grade", "names");
    let ind = -1;
    if (names) {
        if (isNaN(Number(name))) ind = auto_complete_index(name, names, name_col, ",", true, false);
        else if (String(name).trim() == "") ind = 0;
        else ind = Number(name) - 1;
        let display = vec_dot(names[ind], one_hot(name_col, names[0].length), ", ");
        set_str("-", fields.get_name);
        set_str(ind, fields.name);
        if (is_index(ind, names)) {
            set_str(display, fields.get_name);
            for (let i = 1; i <= fields.repeat; i++) set_str(display, fields.get_name + "_" + i);
            let cqt = get_str(fields.q);
            let cq = (cqt == "-") ? -1 : Number(cqt);
            if (cq >= 0) grade_display_student(ind, cq);
        }
    }
}

export function grade_search_question_page() {
    let fields = grade_get_fields();
    let question = get_str(fields.set_q);
    let questions = get_global("grade", "questions");
    let ind = -1;
    if (questions) {
        if (isNaN(Number(question))) ind = auto_complete_index(question, questions, -1, ",", true, false);
        else if (String(question).trim() == "") ind = 0;
        else ind = Number(question) - 1;
        set_str("-", fields.get_q);
        set_str(ind, fields.q);
        if (is_index(ind, questions)) {
            set_str(questions[ind], fields.get_q);
            for (let i = 1; i <= fields.repeat; i++) set_str(questions[ind], fields.get_q + "_" + i);
            let scheme = get_global("grade", grade_scheme_name(questions[ind]));
            for (let i = 1; i <= fields.total; i++) {
                for (let s of fields.scheme) set_str("", field_name(s + i));
            }
            scheme.forEach((s, q) => s.forEach((si, i) => set_str(si, fields.scheme[i] + (q + 1))));
            let cn = get_str(fields.name, "");
            cn = (cn == "-") ? -1 : Number(cn);
            if (cn >= 0) grade_display_student(cn, ind);
        }
    }
}

export function grade_default_page(number = "-1") {
    let fields = grade_get_fields();
    let defaults = [];
    if (number == "-1") {
        let cq = get_num(fields.q);
        if (cq >= 0) {
            let questions = get_global("grade", "questions");
            let scheme = get_global("grade", grade_scheme_name(questions[cq]));
            for (let i in scheme) {
                if (scheme[i][0] && String(scheme[i][0]).startsWith("*")) defaults.push(Number(i) + 1);
            }
        }
    }
    else defaults = str_to_index(get_str(fields.default[get_num(number, 0)]));
    set_boo(str_seq(1, fields.total, 1, fields.c), false);
    if (defaults[0]) defaults.forEach(d => set_boo(fields.c + d, true));
}

// 1 = select, -1 = deselect, 0 = flip
export function grade_check_page(type = "0") {
    let fields = grade_get_fields();
    let field_list = str_seq(1, fields.total, 1, fields.c);
    if (type == "-1") set_boo(field_list, false);
    else {
        let checked = field_list.map(fi => get_boo(fi, false, true));
        if (type == "0") {
            checked = checked.map((c, i) => get_str(fields.d + i).trim() == "" ? c : !c);
        }
        else {
            let start = false;
            for (let i in checked) {
                if (!start && checked[i]) start = true;
                else if (start && !checked[i] && get_str(fields.d + i).trim() != "") checked[i] = true;
                else if (start) start = false;
            }
        }
        set_boo(field_list, checked);
    }
}

// 0 = sort, 1 = insert, -1 = cycle, -2 = unselect
export function grade_swap_page(type = "0") {
    let fields = grade_get_fields();
    let fields_list = str_seq(1, fields.total, 1, fields.s);
    let checks = fields_list.map(fi => get_boo(fi, false, true));
    let indices = get_index(checks, true);
    if (indices.length > 0) {
        let q_list = get_global("grade", "questions");
        let cq = get_num(fields.q, -1);
        let choices = get_global("grade", "choices");
        if (q_list && is_index(cq, q_list)) {
            let q_name = grade_scheme_name(q_list[cq]);
            let scheme = get_global("grade", q_name);
            let perm = seq(0, scheme.length - 1, 1);
            if (type == "0") {
                let choice = get_col(choices, cq);
                let his = indices.map(ind => choice.reduce((s, c) => s + (c.includes(ind) ? 1 : 0), 0));
                let new_indices = get_row(indices, index_sort(his, false));
                indices.forEach((i, ind) => perm[i] = new_indices[ind]);
            }
            else if (type == "-1") indices.forEach((i, ind) => perm[i] = get_i(indices, ind - 1, 0, true));
            else if (type == "1") {
                let n_choice = indices.length;
                if (n_choice) {
                    perm = seq(0, scheme.length - 1 + n_choice, 1);
                    indices.forEach(i => push_index(perm, i));
                    indices.forEach(_ => scheme.push([""]));
                }
            }
            if (type == "0" || type == "-2") set_boo(fields_list, false);
            set_global("grade", q_name, get_row(scheme, perm));
            for (let q in q_list) {
                if (grade_scheme_name(q_list[q]) == q_name) {
                    for (let c of choices) c[q] = map_index(c[q], perm, true);
                }
            }
        }
        grade_search_question_page();
    }
}

export function grade_next_page(move = "1", choice = "0") {
    let fields = grade_get_fields();
    let q_list = get_global("grade", "questions");
    let names = get_global("grade", "names");
    let choices = get_global("grade", "choices");
    let comments = get_global("grade", "comments");
    let cq = get_num(fields.q, -1);
    let cn = get_num(fields.name, -1);
    if (is_index(cq, q_list)) {
        let scheme = get_global("grade", grade_scheme_name(q_list[cq]));
        let scheme_map = i => fields.scheme.map(s => get_str(s + i));
        let c = get_num(choice, 0);
        if (c > 0 && !get_boo(fields.only_one)) c = 0;
        if (is_index(cn, names) && c > 0) {
            choices[cn][cq] = [c - 1];
            comments[cn][cq] = [get_str(fields.p + c)];
        }
        else if (is_index(cn, names) && c == 0) {
            choices[cn][cq] = [];
            comments[cn][cq] = [];
            for (let i = 1; i <= fields.total; i++) {
                let ans = get_str(fields.c + i, "false");
                get_elem(fields.c + i).checked = false;
                if (ans == "true") {
                    let repeat = get_num(fields.r + i);
                    repeat = Math.floor(repeat);
                    if (repeat <= 0) repeat = 1;
                    for (let r = 0; r < repeat; r++) choices[cn][cq].push(i - 1);
                    comments[cn][cq].push(get_str(fields.p + i));
                    for (let r = 0; r < repeat - 1; r++) comments[cn][cq].push("");
                }
            }
            if (choices[cn][cq].length == 0) choices[cn][cq].push(-1);
        }
        for (let i = 1; i <= fields.total; i++) {
            if (get_str(fields.scheme[0] + i).trim() == "") break;
            scheme[i - 1] = scheme_map(i);
        }
        let move_num = get_num(move, 0);
        let from_q = get_num(fields.from_q, 0) - 1;
        let to_q = get_num(fields.to_q, 0) - 1;
        if (is_index(cn, names) && move_num != 0) {
            let move_student = false;
            if (from_q <= cq && cq <= to_q && is_index(from_q, q_list) && is_index(to_q, q_list)) {
                cq += move_num;
                if (cq < from_q) {
                    cq = to_q;
                    move_student = true;
                }
                else if (cq > to_q) {
                    cq = from_q;
                    move_student = true;
                }
            }
            else move_student = true;
            if (move_student) {
                cn += move_num;
                if (cn >= names.length) {
                    cn = 0;
                    cq = Math.min(cq + 1, q_list.length - 1);
                }
                else if (cn < 0) {
                    cn = names.length - 1;
                    cq = Math.max(cq - 1, 0);
                }
            }
            let w = get_str(fields.text_height);
            let h = get_str(fields.text_width);
            for (let i = 1; i <= fields.total; i++) {
                get_elem(fields.m + i).style.width = w;
                get_elem(fields.m + i).style.height = h;
                get_elem(fields.p + i).style.width = w;
                get_elem(fields.p + i).style.height = h;
            }
            set_str(cq + 1, fields.set_q);
            set_str(cn + 1, fields.set_name);
            grade_search_name_page();
            grade_search_question_page();
            get_elem(fields.set_name).select();
        }
    }
}

export function grade_revert_page() {
    let fields = grade_get_fields();
    let output = get_str(fields.outputs).trim();
    if (output) {
        let lines = output.split("\n");
        let title = lines[0].split("\t");
        let out = "## q1";
        let cur = 1;
        for (let t in title) {
            if (t > 1 && title[t] != "Grade" && title[t] != "Comment") out += "\n" + title[t] + ",0,";
            else if (t > 1 && title[t] == "Grade" && t < title.length - 2) {
                out += "\n\n## q" + cur;
                cur++;
            }
        }
        set_str(out, fields.schemes);
        out = "";
        for (let l in lines) {
            if (l > 0) {
                let score = lines[l].split("\t");
                let full_list = [];
                let part_list = [];
                cur = 0;
                for (let i in score) {
                    if (i > 1 && title[i] != "Grade" && title[i] != "Comment") {
                        for (let j = Number(score[i]); j > 0; j--) part_list.push(cur);
                        cur++;
                    }
                    else if (i > 1 && title[i] == "Grade") {
                        if (part_list.length > 0) full_list.push(part_list.join(";"));
                        else full_list.push("-1");
                        part_list = [];
                        cur = 0;
                    }
                }
                out += full_list.join(",") + "\n";
            }
        }
        set_str(out.trim(), fields.choices);
    }
}

export function grade_output_page() {
    let fields = grade_get_fields();
    let choices = get_global("grade", "choices");
    let p_comments = get_global("grade", "comments");
    let q_list = get_global("grade", "questions");
    let names = get_global("grade", "names");
    let prefix = get_global("grade", "prefix");
    let output = "";
    let sep = "\t";
    if (choices) {
        let count = 0;
        let out_scheme = "";
        let done_list = [];
        for (let q of q_list) {
            let q_name = grade_scheme_name(q);
            let scheme = get_global("grade", q_name);
            out_scheme += (out_scheme == "" ? "" : "\n\n") + "## " + q + (!done_list.includes(q_name) ? "\n" + mat_to_str_line(scheme) : "");
            done_list.push(q_name);
            let titles = get_col(scheme, 0);
            output += (count > 0 ? sep : "") + titles.join(sep);
            output += sep + "Grade" + sep + "Comment";
            count++;
        }
        output = "Student" + sep + "ID" + sep + "SIS User ID" + sep + "SIS Login ID" + sep + "Email" + "Total" + sep + "Comments" + sep + output;
        let com_sep = get_str(fields.com_sep, " ");
        let q_sep = get_str(fields.q_sep, "\n");
        let q_stop = "<-";
        let c_out = "";
        for (let c in choices) {
            let total = 0;
            let combine = "";
            count = 0;
            let line = "";
            let cur = "";
            c_out += names[c][0] + "_" + names[c][1] + "\n";
            for (let q in q_list) {
                let scheme = get_global("grade", grade_scheme_name(q_list[q]));
                let points = get_col(scheme, 1).map(get_num);
                let comments = get_col(scheme, 2);
                let n = scheme.length;
                let ones = one_hot(choices[c][q], n);
                line += (count > 0 ? sep : "") + ones.join(sep);
                let grad = vec_dot(ones, points);
                line += sep + grad;
                let adds = get_ij(p_comments, c, q, []);
                let com = vec_dot_comment(comments, ones, adds).trim();
                line += sep + com;
                combine += ((com == "" || combine == "") ? "" : " ") + com;
                cur = vec_dot_comment(comments, ones, adds, replace_slash(com_sep)).trim();
                c_out += cur.startsWith(q_stop) ? " " : replace_slash(q_sep) + cur;
                total += grad;
                count++;
            }
            output += "\n" + prefix[c] + sep + total + sep + combine + sep + line;
            c_out += "\n-----\n";
        }
        set_str(out_scheme, fields.schemes);
        let lines = mat_to_str_line(choices.map(ci => ci.map(cij => vec_to_str(cij, -1, ";", "", ""))), 0, ",");
        lines += "\n\\\\\n" + mat_to_str_line(p_comments.map(ci => ci.map(cij => vec_to_str(cij, -1, ";;", "", ""))), 0, ",,");
        set_str(lines, fields.choices);
        set_str(output, fields.outputs);
        set_str(c_out, fields.commenting);
    }
}

export function grade_extract_page(extract = 1) {
    let fields = grade_get_fields();
    let ex_q = get_boo(fields.ex_q);
    let ex_c = get_boo(fields.ex_c);
    if (ex_q || ex_c) {
        let cols = get_str(fields.extract).split(",");
        let q_list = get_global("grade", "questions");
        let col_names;
        let cq = 0;
        let scheme = [];
        if (ex_c) {
            cq = get_num(fields.q, -1);
            if (cols.length > 0 && is_index(cq, q_list)) {
                scheme = get_global("grade", q_list[cq]);
                col_names = scheme.map(s => substring_between(s[0], "(", ")", false, true).trim());
            }
            else col_names = [];
        }
        else col_names = q_list.map(s => s.trim());
        let ind;
        let ind_list = [];
        for (let cc of cols) {
            ind = get_num(cc, -1);
            if (ind < 0) ind = col_names.indexOf(cc.trim());
            else ind--;
            if (ind >= 0) ind_list.push(ind);
        }
        let choices = get_global("grade", "choices");
        let ys;
        if (extract >= 0) {
            if (ex_q) {
                ind_list = get_ind(choices[0], ind_list);
                ys = get_col(choices, ind_list);
                ys = ys.map(i => i.map(ij => ij.join(";")));
                set_str(mat_to_str_line(ys, 0, ","), fields.ex_out);
            }
            else {
                ys = get_col(choices, cq);
                ys = ys.map(i => one_hot(i, scheme.length));
                ind_list = get_ind(ys[0], ind_list);
                set_str(mat_to_str_line(get_col(ys, ind_list), 0, ","), fields.ex_out);
            }
        }
        else {
            if (ex_q) {
                ind_list = get_ind(choices[0], ind_list);
                ys = str_to_str_mat_line(get_str(fields.ex_out));
                ys = ys.map(yi => yi.map(yij => str_to_vec(yij, false, ";")));
                for (let cn in choices) {
                    for (let i in ind_list) {
                        if (is_index(ind_list[i], choices[cn])) choices[cn][ind_list[i]] = ys[cn][i];
                    }
                }
            }
            else {
                ys = str_to_mat_line(get_str(fields.ex_out));
                ys = ys.map(yi => map_index(one_hot_to_index_list(yi), ind_list, false));
                for (let cn in choices) choices[cn][cq].push(...ys[cn]);
            }
            grade_search_name_page();
            grade_search_question_page();
        }
    }
    set_boo(fields.ex_q, false);
    set_boo(fields.ex_c, false);
}

export function grade_aggregate_page() {
    let fields = grade_get_fields();
    let op = get_str(fields.aggregate);
    let list_text = get_str(fields.ex_out);
    if (!list_text.includes(";")) {
        let list = str_to_mat_line(list_text);
        let out = [];
        if (op == "max") out = list.map(li => Math.max(...li));
        else if (op == "min") out = list.map(li => Math.min(...li));
        else if (op == "add") out = list.map(li => vec_sum(li));
        else if (op == "sub") out = list.map(li => li[1] - li[0]);
        else out = list.map(li => li[0]);
        set_str(out.join("\n"), fields.agg_out);
    }
}

export function grade_scheme_name(s = "") {
    return s.split(":")[0].trim();
}

export function grade_get_fields() {
    let fields = {
        q: "@id_q", name: "@id_name", set_q: "@question", set_name: "@name", repeat: 9,
        get_q: "@full_q", get_name: "@full_name", ind_q: "q_index", ind_name: "@names_index",
        names: "@names", schemes: "@scheme", choices: "@choices", inputs: "@input", outputs: "@output",
        from_q: "@from_q", to_q: "@to_q", d: "@d", c: "@c", m: "@m", r: "@r", p: "@p", s: "@s", scheme: ["@d", "@g", "@m"],
        com_sep: "@com_sep", q_sep: "@q_sep", commenting: "@commenting", set_up: "@locked",
        only_one: "@only_one", text_width: "@text_width", text_height: "@text_height",
        extract: "@extract", ex_q: "@ex_q", ex_c: "@ex_c", ex_out: "@extracted",
        aggregate: "@aggregate", agg_out: "@aggregated",
        default: ["@default_q0", "@default_q1", "@default_q2"], total: 99
    };
    return fields;
}

export function bag_of_words_demo_page(name = "", param = "") {
    let input = get_str(name + "_input", "", true);
    let params = get_params(param, {}, true);
    let lines = params.line ? input.split("\n") : [input];
    let count = lines.map(li => count_char(li, params.first));
    let trans = count_char_trans(input, params.first);
    let bim = normalize_sum_by_row(trans, 1, params.smooth || 0);
    set_str(mat_to_str_line(count), name + "_uni");
    set_str(mat_to_str_line(normalize_sum_by_row(count, 1, params.smooth || 0), 4), name + "_uni_prob");
    set_str(mat_to_str_line(trans), name + "_bi");
    set_str(mat_to_str_line(bim, 4), name + "_bi_prob");
    let lab = seq("a", "z");
    if (params.first) lab.unshift(" ");
    else lab.push(" ");
    let uni = mat_to_bar_chart(count[0], { x_lab: lab });
    set_state("viz", name + "_uni_plot");
    scale_to_canvas(uni, name + "_uni_plot");
    two_paint(name + "_uni_plot", uni);
    let bi = mat_to_mat_plot(bim, { x_lab: lab, y_lab: lab, col: ["white", "black"] });
    set_state("viz", name + "_bi_plot");
    scale_to_canvas(bi, name + "_bi_plot");
    two_paint(name + "_bi_plot", bi);
}

export function train_demo_page(name = "", param = "") {
    set_str("0", name + "_yc");
    let input = get_str(name + "_input", "", true);
    if (input.trim() != "") {
        let params = get_params(param, {}, true);
        let rs = get_str(name + "_rs", "\n", true);
        let cs = get_str(name + "_cs", ",", true);
        let mat = str_to_mat(input, false, rs, cs);
        let col = get_num(name + "_yc", mat[0].length - 1, false, true);
        if (col < 0) col = mat[0].length + col;
        let x = get_col(mat, seq(0, mat[0].length - 1, 1).filter(i => i != col));
        let y = get_col(mat, col);
        let n = x.length;
        let m = x[0].length;
        let k = n_cat(y);
        set_str([n, m, k], [name + "_n", name + "_m", name + "_k"]);
        let train, classify, prob, plot;
        if (name == "log") {
            if (k == 2) {
                train = train_logistic;
                classify = classify_logistic;
                prob = prob_classify_logistic;
                plot = empty_plot;
            }
            else {
                train = train_soft_max;
                classify = classify_soft_max;
                prob = prob_classify_soft_max;
                plot = empty_plot;
            }
        }
        else if (name == "svm") {
            train = train_svm;
            classify = classify_svm;
            prob = prob_classify_svm;
            plot = empty_plot;
        }
        else if (name == "tree") {
            train = train_d_tree;
            classify = classify_d_tree;
            prob = prob_classify_d_tree;
            plot = d_tree_plot;
        }
        else if (name == "bayes") {
            train = train_naive_bayes;
            classify = classify_naive_bayes;
            prob = prob_classify_naive_bayes;
            plot = empty_plot;
        }
        let xm = ext_by_col(x);
        let dn = 20;
        let grid = double_seq(xm[0][0], xm[0][1], 0, dn, xm[1][0], xm[1][1], 0, dn);
        let avg = col_mean(x);
        let c_grid = grid.map(gi => gi.map(gij => set_row(avg, [0, 1], gij)));
        let model = train(x, y, params);
        let pred = activate_mat(c_grid, model, classify);
        if (name == "tree") {
            let ig = "variable\tthreshold\tinfo-gain\tgain-ratio";
            for (let i = 0; i < x[0].length; i++) {
                for (let j = 0; j < x.length; j++) {
                    ig += "\n" + i + "\t" + x[j][i];
                    ig += "\t" + round(info_gain_bin(y, x, x[j][i], ">=", i, false), 6);
                    ig += "\t" + round(info_gain_bin(y, x, x[j][i], ">=", i, true), 6);
                }
            }
            set_str(ig, name + "_ig");
            set_str(count_d_tree(model.tree, true, true), name + "_nn");
            set_str(count_d_tree(model.tree, false, true), name + "_nl");
        }
        else if (name == "bayes") {
            set_str(vec_to_str_line(model.prior, 4), name + "_prior");
            set_str(mat_to_str_line(model.likelihood, 4), name + "_likelihood");
        }
        let objects = mat_to_scatter_plot(x, y);
        let graphs = mat_to_heat_map(pred, [seq(xm[0][0], xm[0][1], 0, 10), seq(xm[1][0], xm[1][1], 0, 10)], { cat: k });
        let parts = plot(model);
        set_state("viz", name + "_decision");
        scale_to_canvas(objects, name + "_plot");
        two_paint(name + "_plot", objects);
        set_state("node", name + "_diagram");
        scale_to_canvas(parts, name + "_diagram");
        two_paint(name + "_diagram", parts);
        set_state("viz", name + "_plot");
        scale_to_canvas(graphs, name + "_decision");
        two_paint(name + "_decision", graphs);
        let tp = classify_vec(x, model, classify);
        let ta = accuracy(tp, y);
        let sd = 1.96 * Math.sqrt((1 - ta) * ta / n);
        set_str(round(ta, 4), name + "_ta");
        set_str(vec_to_str_line(clamp([1 - ta - sd, 1 - ta + sd], 0, 1), 4), name + "_ci");
        let err = get_boo(name + "_err", false);
        let fold = get_num(name + "_fold", 0, false, true);
        if (fold != 0) {
            if (fold <= 0) fold = n;
            let kf = k_fold_validation(x, y, fold, train, classify);
            set_str(vec_to_str_line(kf.accuracy, 4), name + "_va");
            set_str(round(mean(kf.accuracy), 4), name + "_aa");
        }
        let xt, yt, yh, yp;
        let test = get_str(name + "_test", "", true);
        if (test.trim() != "") {
            let xy = str_to_mat(test, false, rs, cs);
            xt = get_col(xy, seq(0, xy[0].length - 1, 1).filter(i => i != col));
            yt = get_col(xy, col);
            yh = classify_vec(xt, model, classify);
            yp = classify_vec(xt, model, prob);
        }
        let sub = get_str(name + "_sub", "", true);
        if (sub.trim() != "") {
            let ns = str_to_vec(sub).map(si => Math.max(Math.floor(n * clamp(si, 0, 1)), 1));
            let sq = seq(Math.min(ns[ns.length - 1], n - 1), n - 1, 1);
            xt = get_row(x, sq);
            yt = get_row(y, sq);
            let acc = [];
            let sr, xr, yr, mr;
            for (let ni of ns) {
                sr = seq(0, ni - 1, 1);
                xr = get_row(x, sr);
                yr = get_row(y, sr);
                mr = train(xr, yr, params);
                yh = classify_vec(xt, mr, classify);
                yp = classify_vec(xt, mr, prob);
                if (err) acc.push(1 - accuracy(yt, yh));
                else acc.push(accuracy(yt, yh));
            }
            set_str(vec_to_str_line(acc, 4), name + "_acc");
            let ap = mat_to_line_plot(ns, acc);
            set_state("viz", name + "_acc_plot");
            scale_to_canvas(ap, name + "_acc_plot");
            two_paint(name + "_acc_plot", ap);
        }
        if (test.trim() != "" || sub.trim() != "") {
            set_str(vec_to_str_line(yh), name + "_pred");
            set_str(mat_to_str_line(yp), name + "_prob");
            if (err) set_str(round(1 - accuracy(yt, yh), 4), name + "_aac");
            else set_str(round(accuracy(yt, yh), 4), name + "_aac");
            set_str(mat_to_str_line(hist_int(yh, k, yt, k)), name + "_confuse");
        }
    }
}

/**
 * Used to add text to an image
 */
export function image_page() {
    let canvas = get_elem("canvas");
    let context = canvas.getContext("2d");
    let img_tag = get_elem("img_pixel");
    let image = get_elem("img");
    let margin = get_num("m", 0, false, true);
    let top = get_num("tm", 0, false, true);
    let bottom = get_num("bm", 0, false, true);
    let left = get_num("lm", 0, false, true);
    let right = get_num("rm", 0, false, true);
    let height = get_num("h", 0, false, true);
    let width = get_num("w", 0, false, true);
    let field = get_str("x", "", true);
    let text = field.split("\n");
    let position = get_str("hp", "", true).toLowerCase();
    let align = get_str("wp", "", true).toLowerCase();
    let indent = get_num("id", 0, false, true);
    let background = get_str("c", "White", true).toLowerCase();
    let color = get_str("c", "Black", true).toLowerCase();
    let size = get_num("s", 0, false, true);
    let space = get_num("sp", 0, false, true);
    let font = get_str("f", "Arial", true);
    if (image && image.height && image.width) {
        let dh = margin * 2 + top + bottom;
        let dw = margin * 2 + left + right;
        let eh = image.height + dh;
        let ew = image.width + dw;
        if (height == 0 && width == 0) {
            height = eh;
            width = ew;
        }
        else if (height == 0) height = eh / ew * width;
        else if (width == 0) width = ew / eh * height;
        canvas.height = height;
        canvas.width = width;
        context.fillStyle = background;
        context.fillRect(0, 0, width, height);
        context.drawImage(image, margin + left, margin + top, width - dw, height - dh);
        if (field.trim() != "") {
            if (size < 1) size *= height;
            if (space < 1) space *= height;
            if (indent < 1) indent *= height;
            let x = (align == "left" ? indent : (align == "right" ? width - indent : 0.5 * width));
            let y = (position == "top" ? size + indent : (position == "bottom" ? height - indent - (text.length - 1) * (size + space) : 0.5 * (height - size - (text.length - 1) * (size + space))));
            context.font = size + "px " + font;
            context.textAlign = align;
            if (color == "auto" || color == "b-w") {
                let mw = text.reduce((s, t) => Math.max(s, font_width(t, -1, font, canvas)), 0);
                let x0 = (align == "left" ? x : (align == "right" ? x - mw : x - 0.5 * mw));
                let y0 = y - size + space;
                let x1 = x0 + mw;
                let y1 = y + (text.length - 1) * (size + space);
                let data = context.getImageData(x0, y0, x1 - x0, y1 - y0).data;
                let r = 0;
                let g = 0;
                let b = 0;
                let n = data.length / 4;
                for (let i = 0; i < n; i++) {
                    r += data[i * 4];
                    g += data[i * 4 + 1];
                    b += data[i * 4 + 2];
                }
                r = round(r / n, 0);
                g = round(g / n, 0);
                b = round(b / n, 0);
                // context.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
                // context.fillRect(x0, y0, x1 - x0, y1 - y0);
                if (color == "auto") color = "rgb(" + (255 - r) + "," + (255 - g) + "," + (255 - b) + ")";
                else color = reverse_color([r, g, b], true);
            }
            context.fillStyle = color;
            for (let t of text) {
                context.fillText(t, x, y);
                y += size + space;
            }
        }
        img_tag.src = canvas.toDataURL();
        img_tag.height = height;
        img_tag.width = width;
    }
}

/**
 * Add prefix to each line of input
 * @param {string} input Input field name
 * @param {string} prefix Prefix field name
 * @returns {any}
 */
export function add_to_start_page(input = "", prefix = "") {
    let inp = get_str(input, "", true, "");
    let pref = get_str(prefix);
    let output = add_to_start(inp, pref, false);
    set_str(output, input);
}

/**
 * Remove prefix to each line of input
 * @param {string} input Input field name
 * @param {string} prefix Prefix field name
 * @returns {any}
 */
export function remove_from_start_page(input = "", prefix = "") {
    let inp = get_str(input, "", true, "");
    let pref = get_str(prefix);
    let output = add_to_start(inp, pref, true);
    set_str(output, input);
}

/**
 * Add suffix to each line of input
 * @param {string} input Input field name
 * @param {string} suffix Suffix or field name
 * @returns {any}
 */
export function add_to_end_page(input = "", suffix = "") {
    let inp = get_str(input, "", true, "");
    let suf = get_str(suffix);
    let output = add_to_end(inp, suf, false);
    set_str(output, input);
}

/**
 * Remove suffix to each line of input
 * @param {string} input Input field name
 * @param {string} suffix Suffix or field name
 * @returns {any}
 */
export function remove_from_end_page(input = "", suffix = "") {
    let inp = get_str(input, "", true, "");
    let suf = get_str(suffix);
    let output = add_to_end(inp, suf, true);
    set_str(output, input);
}

/**
 * Remove lines containing the key
 * @param {string} input Input field name
 * @param {string} key Key or field name
 * @returns {any}
 */
export function remove_lines_contain_page(input = "", key = "") {
    let inp = get_str(input, "", true, "");
    let k = get_str(key);
    let output = keep_lines(inp, k, false);
    set_str(output, input);
}

/**
 * Remove lines not containing the key
 * @param {string} input Input field name
 * @param {string} key Key or field name
 * @returns {any}
 */
export function keep_lines_contain_page(input = "", key = "") {
    let inp = get_str(input, "", true, "");
    let k = get_str(key);
    let output = keep_lines(inp, k, true);
    set_str(output, input);
}

/**
 * Generate sequence
 * @param {string} out out
 * @param {string} start 1 or a
 * @param {string} end 10 or z
 * @param {string} by 1
 * @returns {any}
 */
export function gen_seq_page(out = "", start = "1", end = "10", by = "1", pre = "", post = "", sep = ",,") {
    let st = get_num(start);
    let ed = get_num(end);
    let yb = get_num(by);
    let pr = get_str(pre);
    let po = get_str(post);
    let sp = get_str(sep);
    if (st == ed) {
        let sts = get_str(start);
        let eds = get_str(end);
        set_str(str_seq(sts, eds, yb, pr, po).join(sp), out);
    }
    else set_str(str_seq(st, ed, yb, pr, po).join(sp), out);
}

/**
 * Compute date differences
 * @param {string} d1 Date 1
 * @param {string} d2 Date 2
 * @param {string} out Difference Prefix: year, month, day, hour, minute, second
 */
export function date_diff_page(d1 = "", d2 = "", out = "") {
    let t1 = get_str(d1).trim();
    let t2 = get_str(d2).trim();
    let dt1 = t1 ? new Date(t1) : new Date();
    let dt2 = t2 ? new Date(t2) : new Date();
    let df = new Date("Jan 1");
    let dn = new Date();
    if (dt1.getFullYear() == df.getFullYear()) dt1.setFullYear(dn.getFullYear());
    if (dt2.getFullYear() == df.getFullYear()) dt2.setFullYear(dn.getFullYear());
    let v1 = dt1.valueOf();
    let v2 = dt2.valueOf();
    if (v1 > v2) {
        dn = dt2;
        dt2 = dt1;
        dt1 = dn;
        v1 = dt1.valueOf();
        v2 = dt2.valueOf();
    }
    set_str(dt1.toDateString() + " " + dt1.toTimeString(), d1);
    set_str(dt2.toDateString() + " " + dt2.toTimeString(), d2);
    let del = v2 - v1;
    let rm = dt2.getMonth() >= dt1.getMonth() ? 0 : 1;
    let year = dt2.getFullYear() - dt1.getFullYear() - rm;
    let month = dt2.getMonth() + 12 * rm - dt1.getMonth();
    dt1.setFullYear(df.getFullYear());
    dt2.setFullYear(df.getFullYear());
    dt1.setMonth(df.getMonth());
    dt2.setMonth(df.getMonth());
    let day = Math.floor(del / (1000 * 60 * 60 * 24));
    del = del - day * 1000 * 60 * 60 * 24;
    let hour = Math.floor(del / (1000 * 60 * 60));
    del = del - hour * 1000 * 60 * 60;
    let minute = Math.floor(del / (1000 * 60));
    del = del - minute * 1000 * 60;
    let second = Math.floor(del / 1000);
    set_str(year, out + "year");
    set_str(month, out + "month");
    set_str(day, out + "day");
    set_str(hour, out + "hour");
    set_str(minute, out + "minute");
    set_str(second, out + "second");
}

/**
 * Align table
 * @param {string} input Input
 * @param {string} sep Separator 
 */
export function align_table_page(input = "", sep = ";;") {
    let sp = get_str(sep);
    if (sp.trim() == "") sp = ";;";
    let inp = get_str(input, "", true, "");
    let lines = inp.split("\n");
    let table = [];
    let row = [];
    let col = 0;
    for (let ln of lines) {
        row = ln.split(sp);
        table.push(row);
        col = Math.max(row.length);
    }
    let len = rep(0, col);
    for (let tl of table) {
        for (let i = 0; i < col; i++) {
            if (i < tl.length) {
                len[i] = Math.max(len[i], tl[i].length);
            }
        }
    }
    let text = ""
    for (let tl of table) {
        for (let i = 0; i < col; i++) {
            if (i < tl.length) {
                tl[i] = pad_str(tl[i], len[i], false);
            }
        }
        text += tl.join(sp) + "\n";
    }
    set_str(text.trim(), input);
}

/**
 * Replace from by tto in the string input
 * @param {string} input Input field name
 * @param {string} from The string to be replaced or field name
 * @param {string} tto The string replacing it or field name
 * @param {string} incr The replacing string increase by incr each time
 * @param {string} every Increment every every time
 * @param {string} pre Add to the beginning of the strings
 * @param {string} post Add to the end of the strings
 * @returns {any}
 */
export function replace_page(input = "", from = "", tto = "", incr = "*", every = "1", pre = "", post = "") {
    let inp = get_str(input, "", true, "");
    let fro = [get_str(from)];
    let ttt = [get_str(tto)];
    let byy = get_str(incr);
    let eve = get_num(every);
    if (pre != "" || post != "") {
        fro = fro[0].split(",,").map(f => get_str(pre) + f + get_str(post));
        ttt = ttt[0].split(",,").map(t => get_str(pre) + t + get_str(post));
    }
    else {
        fro = fro[0].split(",,");
        ttt = ttt[0].split(",,");
    }
    let output = "";
    if (byy == "*") {
        if (fro.length > 1) output = replace(inp, fro, ttt);
        else output = replace(inp, fro.join(",,"), ttt);
    }
    else output = replace_seq(inp, fro[0], Number(ttt[0]), Number(byy), eve);
    set_str(output, input);
}

/**
 * Replace from by tto in the string input
 * @param {string} input Input field name
 * @param {string} times Number of times to repeat
 * @param {string} sep Line separator
 * @returns {any}
 */
export function repeat_lines_page(input = "", times = "2", sep = "\n") {
    let inp = get_str(input, "", true, "");
    let ttt = get_num(times, 2);
    let output = rep(inp.trim(), ttt).join(get_str(sep, "\n", false, "nt"));
    set_str(output, input);
}

/**
 * Sort the lines
 * @param {string} input Input field name
 * @param {string} sep Line separator
 * @returns {any}
 */
export function sort_lines_page(input = "", sep = "\n") {
    let div = get_str(sep, "\n", false, "nt");
    let lines = get_str(input, "", true, "").split(div);
    lines.sort();
    set_str(lines.join(div), input);
}

/**
 * Combine two files into the first one
 * @param {string} input Input field name
 * @param {string} aux The other file or field name
 * @param {string} inter String in between
 */
export function append_file_page(input = "", aux = "", inter = "") {
    let mid = get_str(inter).trim();
    if (mid != "") mid += "\n";
    set_str(get_str(input).trim() + "\n" + mid + get_str(aux).trim(), field_name(input));
}

/**
 * Sync the slider values with the value displays
 * @param {string} sliders Slider names, comma separated
 * @param {string} values Value field names, comma separated
 * @param {string} check On changed check
 * @param {string} value Value on changed
 */
export function sync_slider_page(sliders = "", values = "", check = "", value = "", vec = "") {
    sync_slider(sliders.split(","), values.split(","), check, value, vec);
}

export function get_object_bounds(obj = []) {
    let zb = to_bound([[0, 1], [0, 1]]);
    let bds = [zb, zb];
    for (let o of obj) {
        if (starts_with(o.type, "scale")) {
            bds[0] = o.bd0;
            bds[1] = o.bd1;
        }
    }
    for (let o of obj) {
        if (starts_with(o.type, "axis") && o.bd0) bds[0] = o.bd0;
    }
    return bds;
}

export function reset_object_bounds(obj = [], existing = []) {
    let bds = get_object_bounds(existing);
    scale_bounding_box(obj, bds[0], bds[1]);
}

export function add_abc_line_page(canvas = "", weights = "", order = "abc", color = "black") {
    let obj = get_canvas_objects(canvas);
    let line = get_object_by_type(obj, "line", true);
    let text = get_str(weights, "");
    if (text) {
        let w = str_to_vec(text, false);
        if (w.length == 3) {
            if (order == "cab") w = [w[1], w[2], w[0]];
            let nl = w_to_line(w, 0, 0, 1, 1);
            let bds = get_object_bounds(obj);
            nl.c0 = color;
            nl.c1 = color;
            scale_bounding_box(nl, bds[0], bds[1]);
            if (line) {
                line.x0 = nl.x0;
                line.x1 = nl.x1;
                line.y0 = nl.y0;
                line.y1 = nl.y1;
            }
            else obj.push(nl);
            two_paint(canvas, [...obj]);
        }
    }
}

export function per_demo_page() {
    let text = get_str("@per_input");
    if (!text.trim()) {
        let dx = rand(-1, 1, 10, 2);
        let dw = [...rand(-1, 1, 2), 0];
        let dy = dx.map(xi => vec_dot(xi, dw) >= 0 ? 1 : 0);
        text = mat_to_str_line(col_bind(dx, dy), 2);
        set_str(text, "per_input");
    }
    let data = str_to_mat_line(text);
    let x = get_col(data, [0, 1]);
    let y = get_col(data, 2);
    let ind = get_num("@canvas_highlight_name", 0);
    let w = str_to_vec(get_str("@per_weight"));
    let lam = get_num("@per_learn", 0.01);
    let fb = get_boo("@per_fb");
    let obj = [];
    let ai = vec_dot(x[ind], w, 1) >= 0 ? 1 : 0;
    w = vec_add(w, [...x[ind], fb ? 0 : 1], 1, -lam * (ai - y[ind]));
    set_str(vec_to_str_line(w, 2), "@per_weight");
    obj.push({ type: "axis", x0: -1, y0: 0, x1: 1, y1: 0 });
    obj.push({ type: "axis", x0: 0, y0: -1, x1: 0, y1: 1 });
    let line = w_to_line_bound(w, { min_x: -1, min_y: -1, max_x: 1, max_y: 1 });
    line.t0 = 3;
    obj.push(line);
    if (line.x1 != line.x0 && line.y1 != line.y0) {
        let mx = 0.5 * (line.x0 + line.x1);
        let my = 0.5 * (line.y0 + line.y1);
        let u = unit_vec([w[0], w[1]], -0.1);
        obj.push({ type: "line", x0: mx, y0: mx, x1: mx + u[0], y1: mx + u[1], c0: "red", t0: 3 });
    }
    let pt = mat_to_points(x, y, { dx0: 0.02 });
    if (pt[ind]) {
        pt[ind].t0 = 3;
        pt[ind].c0 = "black";
    }
    for (let i = 0; i < pt.length; i++) pt[i].name = i;
    obj.push(...pt);
    scale_to_canvas(obj, "canvas");
    set_state("highlight_one", "canvas");
    two_paint("canvas", obj);
}

export function rand_mn_ist_page(output = "", input = "0") {
    let d = d0;
    let digit = get_str(input);
    if (digit == "0") d = d0;
    else if (digit == "1") d = d1;
    else if (digit == "2") d = d2;
    else if (digit == "3") d = d3;
    else if (digit == "4") d = d4;
    else if (digit == "5") d = d5;
    else if (digit == "6") d = d6;
    else if (digit == "7") d = d7;
    else if (digit == "8") d = d8;
    else if (digit == "9") d = d9;
    let t = rand_elem(d);
    let nt = t.map(ti => ti / 255);
    set_str(vec_to_str(nt, 4, ",", "", ""), output);
}

export function drawing_feature_page(canvas = "", output = "") {
    let obj = get_canvas_objects(canvas);
    let grid = get_object_by_type(obj, "grid", true);
    if (grid) set_str(vec_to_str(flatten(grid.mat), 4, ",", "", ""), output);
}

export function plot_image_page(input = "", output = "", nx = "-1", ny = "-1") {
    let mat;
    let text = get_str(input, "0").trim();
    if (text.includes("\n")) mat = str_to_mat_line(text, false);
    else mat = reshape(str_to_vec(text, false), get_num(nx, -1), get_num(ny, -1));
    let max = mat_max(mat);
    let min = mat_min(mat);
    mat = scale_mat_by_col(mat, [min, max], [0, 1]);
    let objects = [{ type: "grid", cts: true, mat: mat, x0: 0, y0: 0, x1: 1, y1: 1, c0: "grey", c1: ["white", "black"] }];
    scale_to_canvas(objects, output, 0);
    set_state("select", output);
    two_paint(output, objects);
}

export function plot_gallery_page(input = "", output = "", nx = "-1", ny = "-1", mx = "-1", my = "-1", gap = "0.05") {
    let mat;
    let img = reshape(get_str(input, "0").trim().split("\n"), get_num(mx, -1), get_num(my, -1));
    let obj = [];
    let dx = get_num(gap, 0.05);
    for (let i = 0; i < img.length; i++) {
        for (let j = 0; j < img[i].length; j++) {
            let im = reshape(str_to_vec(img[i][j], false), get_num(nx, -1), get_num(ny, -1));
            let max = mat_max(im);
            let min = mat_min(im);
            mat = scale_mat_by_col(im, [min, max], [0, 1]);
            obj.push({ type: "grid", cts: true, mat: mat, x0: j, y0: img.length - i - 1, x1: j + 1 - dx, y1: img.length - i - dx, c0: "", c1: ["white", "black"] });
        }
    }
    scale_to_canvas(obj, output, 0);
    two_paint(output, obj);
}

export function kernel_demo_page(canvas = "canvas", scale = "scale", plane = "plane") {
    let objects = [];
    let n = get_num("@count", 100);
    let side = get_str("@data", "Circle");
    let t = 0;
    if (side == "Side-x") t = 1;
    else if (side == "Side-y") t = 2;
    let x = rand(-10, 10, n, 3);
    let y = rep(0, n);
    for (let i = 0; i < n; i++) {
        x[i][2] = 0;
        if (t == 0) y[i] = (x[i][0] * x[i][0] + x[i][1] * x[i][1] <= 6 * 6 ? 1 : 0);
        else if (t == 1) y[i] = (x[i][0] * x[i][0] <= 5 * 5 ? 1 : 0);
        else if (t == 2) y[i] = (x[i][1] * x[i][1] <= 5 * 5 ? 1 : 0);
    }
    let p = mat_to_points(x, y);
    objects.push({ type: "camera", x0: 20, y0: 0, z0: 20 });
    objects.push({ type: "plane", wx: 0, wy: 0, wz: 1, b: 0, sx: 20, sy: 20, c0: "lightgray", c1: "lightgray" });
    objects.push(...p);
    let move = function () {
        let z = get_num("@scale", 0);
        let type = get_str("@kernel", "Quadratic");
        let s = 0;
        if (type == "Square-x") s = 1;
        else if (type == "Square-y") s = 2;
        let points = get_object_by_type(objects, "point");
        for (let p of points) {
            if (s == 0) p.z = z / 50 * (p.x * p.x + p.y * p.y);
            else if (s == 1) p.z = z / 50 * (p.x * p.x);
            else if (s == 2) p.z = z / 50 * (p.y * p.y);
            p.up = true;
        }
        let w = get_num("@plane", 0);
        let plane = get_object_by_type(objects, "plane", true);
        if (plane) {
            plane.b = -w;
            plane.up = true;
        }
    };
    set_func(canvas, move);
    three_paint(canvas, objects);
}

export function plot_points_page(canvas = "plot", data = "x", color = "y") {
    let x = str_to_mat_line(get_str(data, "").trim());
    let y = str_to_vec(get_str(color, "").trim());
    let obj = mat_to_points(x, y, {});
    console.log(x, y, obj);
    three_paint(canvas, obj);
}

export function transform_map_page(canvas = "canvas", input = "input", size = "5", classes = "2") {
    let n = get_num(size, 3);
    n = 3;
    let nc = get_num(classes, 2);
    let x = rep(0, (2 * n + 1) * (2 * n + 1), 2);
    let y = rep(0, (2 * n + 1) * (2 * n + 1));
    let c = 0;
    for (let i = -n; i <= n; i++) {
        for (let j = -n; j <= n; j++) {
            x[c][0] = i;
            x[c][1] = j;
            if (nc == 2) y[c] = i < j ? 0 : 1;
            else y[c] = 0;
            c++;
        }
    }
    let text = get_str(input);
    if (text.trim()) {
        let mat = str_to_mat_line(text, true);
        if (mat.length == 2 && mat[0].length == 2 && mat[1].length == 2) {
            x = mat_mul(x, transpose(mat));
        }
    }
    let obj = mat_to_scatter_plot(x, y);
    scale_to_canvas(obj, canvas);
    two_paint(canvas, obj);
}
//#endregion

export function blank_test() {
    let input = get_str("@input");
    let param = get_str("@param");
    let output = "";
    let objects = [];
    output += input + param;
    scale_to_canvas(objects, "plot");
    two_paint("plot", objects);
    set_str(output, "@output");
}

/**
 * Find the first cell in matrix that's not not
 * @param {any[][]} mat Matrix
 * @param {any} not Check not
 * @returns {number[]}
 */
export function mat_index_of(mat = [[]], not = 0) {
    for (let i = 0; i < mat.length; i++) {
        for (let j = 0; j < mat[i].length; j++) {
            if (mat[i][j] == not) return [i, j];
        }
    }
    return [-1, -1];
}

/**
 * Label matching between two vector
 * @param {string[]} ans The answer
 * @param {string[]} sol The solution
 * @returns {number[]}
 */
export function match_char(ans = [], sol = []) {
    let n = Math.min(ans.length, sol.length);
    let t = rep(3, n);
    let ra = [];
    let rs = [];
    for (let i = 0; i < n; i++) {
        if (ans[i] == sol[i]) t[i] = 1;
        else {
            ra.push(i);
            rs.push(sol[i]);
        }
    }
    let ind = -1;
    for (let i = 0; i < ra.length; i++) {
        ind = index_of(rs, ans[ra[i]]);
        if (ind >= 0) {
            t[ra[i]] = 2;
            rs.splice(ind, 1);
        }
    }
    return t;
}

/**
 * Find which row of m is r
 * @param {any[][]} m Matrix
 * @param {any[]} r Row 
 * @returns {number}
 */
export function index_of_row(m = [[]], r = []) {
    let n = m.length;
    let nn = 0;
    let nr = r.length;
    let ck = true;
    for (let i = 0; i < n; i++) {
        nn = Math.min(m[i].length, nr);
        ck = true;
        for (let j = 0; j < nn; j++) {
            if (r[j] != m[i][j]) {
                ck = false;
                break;
            }
        }
        if (ck) return i;
    }
    return -1;
}

/**
 * List of words satisfying the conditions
 * @param {string[][]} ans Answer list
 * @param {number[][]} can Color of answer
 * @param {string[][]} lst List of words
 * @returns {string[][]}
 */
export function word_le_list(ans = [[]], can = [[]], lst = [[]]) {
    let n = ans[0].length;
    if (!ans[0][0]) return lst.filter(li => li.length == n);
    let temp = rep("", n);
    let rem = [];
    let not = [];
    for (let i = 0; i < ans.length; i++) {
        if (ans[i][0]) {
            for (let j = 0; j < n; j++) {
                if (can[i][j] == 1) temp[j] = ans[i][j];
            }
        }
        else break;
    }
    for (let i = 0; i < ans.length; i++) {
        if (ans[i][0]) {
            for (let j = 0; j < n; j++) {
                if (can[i][j] == 2 && index_of(temp, ans[i][j]) < 0) rem.push(ans[i][j]);
            }
        }
        else break;
    }
    for (let i = 0; i < ans.length; i++) {
        if (ans[i][0]) {
            for (let j = 0; j < n; j++) {
                if (can[i][j] == 3 && index_of(temp, ans[i][j]) < 0 && index_of(rem, ans[i][j]) < 0) not.push(ans[i][j]);
            }
        }
        else break;
    }
    let out = [];
    let ck = true;
    for (let i = 0; i < lst.length; i++) {
        if (n == lst[i].length) {
            ck = true;
            for (let j = 0; j < n; j++) {
                if ((temp[j] && temp[j] != lst[i][j]) || index_of(not, lst[i][j]) >= 0) {
                    ck = false;
                    break;
                }
            }
            if (ck) {
                for (let j = 0; j < rem.length; j++) {
                    if (index_of(lst[i], rem[j]) < 0) {
                        ck = false;
                        break;
                    }
                }
            }
            if (ck) out.push(lst[i]);
        }
    }
    return out;
}

/**
 * Wor-dle!
 * @param {string} letter The current letter 
 * @param {string[]} sol The solution
 * @param {string[][]} ans The answer
 * @param {number[][]} can Color of answer
 * @param {string[][]} key The keyboard 
 * @param {number[][]} cke Color of keyboard
 * @param {string[][]} lst The list of all words
 * @param {boolean} nw Whether to allow non-word
 * @param {boolean} ic Whether to allow incomplete word
 * @param {object} msg The message object
 */
export function word_le(letter = "s", sol = [], ans = [[]], can = [[]], key = [[]], cke = [[]], lst = [[]], nw = false, ic = false, msg = "") {
    let cur = mat_index_of(ans, "");
    if (letter == "<") {
        if (cur[1] > 0) ans[cur[0]][cur[1] - 1] = "";
        else if (cur[1] == 0 && cur[0] > 0 && can[cur[0] - 1][0] == 0) ans[cur[0] - 1][ans[cur[0] - 1].length - 1] = "";
    }
    else if (letter == ">") {
        if (cur[0] > 0 && cur[1] == 0) {
            let an = ans[cur[0] - 1];
            let iw = index_of_row(lst, an);
            if (iw >= 0) {
                let match = match_char(an, sol);
                let ch = [-1, -1];
                can[cur[0] - 1] = match;
                for (let i = 0; i < match.length; i++) {
                    ch = mat_index_of(key, an[i]);
                    if (match[i] == 3) cke[ch[0]][ch[1]] = 3;
                    else cke[ch[0]][ch[1]] = 1;
                }
                if (vec_sum(match) == match.length) {
                    for (let i = cur[0]; i < ans.length; i++) {
                        for (let j = 0; j < ans[i].length; j++) ans[i][j] = "*";
                    }
                    let out = "Word" + "le " + sol.join("") + " " + cur[0] + "/" + ans.length + "\n";
                    for (let i = 0; i < cur[0]; i++) {
                        for (let j = 0; j < ans[i].length; j++) {
                            if (can[i][j] == 1) out += String.fromCodePoint(0x1F7E9);
                            else if (can[i][j] == 2) out += String.fromCodePoint(0x1F7E8);
                            else if (can[i][j] == 3) out += String.fromCodePoint(0x2B1C);
                        }
                        out += "\n";
                    }
                    set_str(out, "share");
                    msg.txt = out;
                }
            }
            else msg.txt = an.join("") + " is not in the list.";
        }
        else if (ic) {
            for (let i = cur[1]; i < ans[cur[0]].length; i++) ans[cur[0]][i] = "*";
            word_le(letter, sol, ans, can, key, cke, lst, nw, ic, msg);
        }
        else msg.txt = "Incomplete word.";
    }
    else if (letter == "?") {
        let cot = word_le_list(ans, can, lst);
        let pos = cot.map(ci => ci.join(""));
        msg.txt = rand_subset(pos, 30);
        set_str(pos.join("\n"), "out");
    }
    else {
        if (cur[0] >= 0 && (cur[1] > 0 || (cur[1] == 0 && (cur[0] == 0 || can[cur[0] - 1][can[cur[0] - 1].length - 1] > 0)))) ans[cur[0]][cur[1]] = letter;
    }
}

export function word_le_edit(i, g, edit = false) {
    if (edit && g.mat[i[0]][i[1]] && g.txs[i[0]][i[1]]) g.mat[i[0]][i[1]] = Math.max(1, (g.mat[i[0]][i[1]] + 1) % 4);
}

export function word_page() {
    let file = get_str("@dl", "Word" + "le");
    let fr = get_boo("@fr", false);
    let nw = get_boo("@nw", false);
    let ed = get_boo("@ed", false);
    let ic = get_boo("@ic", false);
    let date = new Date();
    let word = "";
    let select = "";
    if (file == "Word" + "le") {
        word = world;
        select = word5;
    }
    else {
        word = pokemon;
        select = pokemon;
    }
    let list = word.toUpperCase().split(",").map(wi => wi.split("")).filter(fi => fi.length <= 10 && index_of(fi, "-") < 0);
    let find = select.toUpperCase().split(",").map(wi => wi.split("")).filter(fi => fi.length <= 10 && index_of(fi, "-") < 0);
    if (!fr) rand_seed("!" + date.getFullYear() + date.getMonth() + date.getDate());
    let sol = rand_elem(find);
    while (index_of_row(list, sol) < 0) sol = rand_elem(find);
    console.log(sol);
    let n = sol.length;
    let key = [["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"], ["A", "S", "D", "F", "G", "H", "J", "K", "L", "*"], [">", "Z", "X", "C", "V", "B", "N", "M", "?", "<"]];
    let cke = rep(0, 3, 10);
    let ans = rep("", 6, n);
    let can = rep(0, 6, n);
    let col = ["white", "green", "yellow", "gray"];
    let obj = [];
    let msg = { type: "msg", txt: "" };
    obj.push({ type: "grid", x0: -4.5, x1: 4.5, y0: 0, y1: 3, c0: "black", c1: col, mat: cke, txt: key, clk: (i, g) => word_le(g.txs[i[0]][i[1]], sol, ans, can, key, cke, list, nw, ic, msg) });
    obj.push({ type: "grid", x0: -0.5 * n, x1: 0.5 * n, y0: 3.5, y1: 9.5, c0: "black", c1: col, mat: can, txt: ans, clk: (i, g) => word_le_edit(i, g, ed) });
    obj.push(msg);
    scale_to_canvas(obj, "main", 5);
    set_state("click", "main");
    two_paint("main", obj);
}

/** 
 * Update options of an select
 * @param {string} field Field name
 * @param {string|string[]} list List of options
 */
export function update_select(field = "select", list = [], sep = ",,") {
    if (typeof list == "string") update_select(field, list.split(sep));
    else {
        let sel = get_elem(field);
        if (sel) {
            let n = sel.length;
            for (let i = n - 1; i >= 0; i--) sel.remove(i);
            n = list.length;
            for (let li of list) {
                let option = document.createElement("option");
                option.text = li;
                option.value = li;
                sel.add(option);
            }
        }
    }
}

export function split_blocks(text = "", start = "", end = "", comment = []) {
    let list = [];
    let lines = text.split("\n");
    let test = "";
    let started = false;
    let ignore = comment.filter(ci => ci != "");
    for (let line of lines) {
        if (!ignore.length || !starts_with(line, ignore)) {
            if (started && end && starts_with(line, end)) {
                test += line;
                list.push(test);
                test = "";
                started = false;
            }
            else if (starts_with(line, start)) {
                if (started) {
                    list.push(test);
                    test = "";
                }
                else {
                    started = true;
                    test = "";
                }
            }
            test += line + "\n";
        }
    }
    if (started && test.trim()) list.push(test);
    return list;
}

export function sort_text_page() {
    let file = get_str("sort", "", true);
    let sec = get_str("sec", "", true) || "@@@@";
    let fin = get_str("fin", "", true) || "";
    let sub = get_str("sub", "", true) || "@@@";
    let end = get_str("end", "", true) || "@@@";
    let pre = get_str("pre", "", true) || "@@";
    let post = get_str("post", "", true) || "{CS540Q}(q:##)";
    let sec_list = split_blocks(file, sec, fin);
    let sub_list = sec_list.map(si => split_blocks(si, sub, end, [sec, fin]));
    let sec_name = sec_list.map(si => substring_between(si, sec, "\n"));
    let sub_name = sub_list.map(si => si.map(sij => substring_between(sij, sub, "\n")));
    let sel = get_str("dis", "", true).trim();
    let ind = sel ? index_of(sec_name, sel) : -1;
    let n = 50;
    let sec_ex = [" ", ...sec_name];
    if (is_index(ind, sec_name)) {
        let check = "";
        let tx = "";
        let jnd = -1;
        let move = false;
        if (sec_name[ind] == get_str("last", "", true)) {
            let order = [];
            let m = -1;
            for (let i = n - 1; i > -1; i--) {
                check = get_str("sel" + (i + 1), "", true).trim();
                tx = get_str("itc" + (i + 1), "", true);
                if (check) {
                    jnd = index_of(sec_name, check);
                    if (is_index(jnd, sub_list)) {
                        sub_list[jnd].push(tx);
                        sub_list[ind].splice(i, 1);
                        move = true;
                    }
                }
                jnd = get_num("itl" + (i + 1), 0, false, true);
                if (jnd == 0) jnd = n + 1;
                order.unshift(jnd);
                if (m < 0 && get_str("itc" + (i + 1), "", true)) m = i + 1;
            }
            if (!move) {
                let ins = arg_sort(order);
                let sub_new = rep("", m);
                for (let i = 0; i < m; i++) sub_new[i] = get_str("itc" + (ins[i] + 1), "", true);
                sub_list[ind] = sub_new;
            }
            let text = "";
            for (let i = 0; i < sec_name.length; i++) {
                text += sec + sec_name[i] + "\n";
                text += sub_list[i].join("\n\n");
                text += "\n" + fin + "\n";
            }
            set_str([text], "sort");
            clipboard("sort");
            set_str("----", "last");
            sort_text_page();
        }
        else {
            let m = sub_name[ind].length;
            let sub_ex = [" ", ...str_seq(1, m, 1)];
            let ts = "";
            for (let i = 0; i < n; i++) {
                set_str(i < m ? sub_name[ind][i] : "", "it" + (i + 1));
                set_str(i < m ? [sub_list[ind][i]] : "", "itc" + (i + 1));
                update_select("sel" + (i + 1), sec_ex, ",");
                update_select("itl" + (i + 1), sub_ex, ",");
                if (i < m) ts += pre.replace("##", "" + (i + 1)) + sub_name[ind][i] + post.replace("##", "" + (i + 1)) + "\n";
            }
            set_str([ts], "com");
            set_str(sec_name[ind], "last");
        }
    }
    else update_select("dis", sec_ex, ",");
}

export function update_root_demo_page() {
    let type = get_str("@m");
    let x0 = get_num("@xa", 0);
    let x1 = get_num("@xb", 1);
    let xn = round(get_num("@xn") / (x1 - x0) - x0, 2);
    if (type == "Newton") set_str(xn, "@xo");
    else if (type == "Secant") {
        set_str(get_num("@xoo"), "@xo");
        set_str(xn, "@xoo");
    }
    else {
        let wn = get_str("@wn", "both");
        if (wn == "both") {
            set_str(xn, "@xoo");
            set_str(xn, "@xo");
        }
        else set_str(xn, wn);
    }
    root_demo_page();
}

export function root_demo_page() {
    let object = [];
    let x0 = get_num("@xa", 0);
    let x1 = get_num("@xb", 1);
    let dx = (x1 - x0) / 100;
    let fun = get_str("@f", "0");
    let xo = get_num("@xo", 0) * (x1 - x0) + x0;
    let xoo = get_num("@xoo", 1) * (x1 - x0) + x0;
    let f = math_to_fun(fun, get_str("@x", "x"));
    let type = get_str("@m");
    let vis = get_str("@v", "Visible") == "Visible";
    let y0 = Math.min(f(x0), f(x1));
    let y1 = Math.max(f(x0), f(x1));
    let xp = x0;
    let fxp = f(xp);
    let fx = fxp;
    set_str(xo, "x0");
    set_str(xoo, "x00");
    for (let i = x0; i < x1; i += dx) {
        fx = f(i);
        if (vis) object.push({ type: "line", x0: i, y0: f(i), x1: i + dx, y1: f(i + dx), t0: 5, c0: "red" });
        y0 = Math.min(y0, fx);
        y1 = Math.max(y1, fx);
        xp = i;
        fxp = fx;
    }
    object.push({ type: "line", x0: 0, y0: y0, x1: 0, y1: y1 });
    object.push({ type: "line", x0: x0, y0: 0, x1: x1, y1: 0 });
    xp = xo;
    fxp = f(xp);
    object.push({ type: "circle", x: xp, y: fxp, r: 0.03, c1: "blue" });
    object.push({ type: "line", x0: xp, y0: 0, x1: xp, y1: fxp, c0: "blue", t0: 1 });
    let eps = 0.0001;
    let xpp = xp;
    let fpp = fxp;
    let xn = xp;
    if (type == "Secant" || type == "Bisection") {
        xpp = xoo;
        fpp = f(xpp);
        object.push({ type: "circle", x: xpp, y: fpp, r: 0.03, c1: "blue" });
        object.push({ type: "line", x0: xpp, y0: 0, x1: xpp, y1: fpp, c0: "blue", t0: 1 });
    }
    if (type == "Newton" || type == "Secant") {
        let dxp = (type == "Newton" ? (f(xp + eps) - f(xp - eps)) / (2 * eps) : (fxp - fpp) / (xp - xpp));
        let bxp = fxp - dxp * xp;
        xn = -bxp / dxp;
        let tg = ab_to_line(dxp, bxp, x0, y0, x1, y1);
        object.push({ ...tg, c0: "green", t0: 1 });
        if (xn >= x0 && xn <= x1) object.push({ type: "circle", x: xn, y: 0, r: 0.03, c1: "green" });
    }
    if (type == "Bisection") {
        xn = 0.5 * (xp + xpp);
        let fxn = f(xn);
        object.push({ type: "circle", x: xn, y: fxn, r: 0.03, c1: "green" });
        object.push({ type: "line", x0: xn, x1: xn, y0: 0, y1: fxn, t0: 1, c0: "green" });
        if (fxn * fxp < 0) {
            set_str("xoo", "@wn");
            object.push({ type: "line", x0: xp, x1: xn, y0: 0, y1: 0, t0: 5, c0: "green" });
        }
        else if (fxn * fpp < 0) {
            set_str("xo", "@wn");
            object.push({ type: "line", x0: xpp, x1: xn, y0: 0, y1: 0, t0: 5, c0: "green" });
        }
        else set_str("both", "@wn");
    }
    set_str(round(xn, 2), "xn");
    scale_to_canvas(object, "plot");
    two_paint("plot", object);
}

export function test3() {
    let text = get_str("@input").split("\n");
    let out = "";
    let name = "";
    let author = "";
    let year = "";
    for (let t of text) {
        if (starts_with(t.trim(), "@")) name = substring_between(t, "{", ",");
        else if (starts_with(t.trim(), "author")) author = substring_between(t, "{", "}").split(" and ").map(a => a.charAt(0)).join("");
        else if (starts_with(t.trim(), "year")) {
            year = substring_between(t, "{", "}");
            out += "@@[" + author + year + "] " + name + "\n";
        }
    }
    console.log(out);
    set_str(out, "@input");
}

export function tex_global_page(input = "@input", output = "@output") {
    let text = get_str(input, "", true, "").split("\n");
    let out = "";
    let name = "";
    for (let t of text) {
        name = substring_between(t, "def\\", "{", true, false);
        if (t.length > 4 && name.length > 1) out += name + ";;";
    }
    set_str(out, output);
}

export function test1() {
    let date = str_to_vec("6,28");
    let days = str_to_vec("6, 0, 0, 0, 7, 0, 0, 0, 7, 0, 0, 0, 7, 0, 7, 0, 7, 0, 0, 0, 7, 0, 2, 0");
    let pre = "!!## @@dl=";
    let post = "";
    let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let d = new Date();
    d.setMonth(date[0] - 1);
    d.setDate(date[1]);
    let out = "";
    for (let i = 0; i < days.length; i++) {
        d.setDate(d.getDate() + days[i]);
        out += pre.replace("##", String(i + 1)) + months[d.getMonth()] + " " + d.getDate() + post + "\n";
    }
    set_str(out, "output");
}

export function to_top_page() {
    window.scrollTo(0, 0);
}

export function gd_demo_page() {

}

export function ent_demo_page() {

}

export function img_grad_demo_page() {

}

export function cnn_demo_page() {

}

export function filter_demo_page() {

}

export function hmm_demo_page() {

}

export function rnn_demo_page() {

}

export function mab_demo_page(type = "") {
    let bc = "diag";
    let pc = "plot";
    let na = get_num("@na", 3);
    if (type == "") {
        let seed = get_str("@code");
        if (seed) {
            rand_seed(seed);
            set_str("4", "@na");
            set_str("40", "@nt");
        }
        else rand_seed();
        set_str("", ["data", "means", "counts", "total", "regret"]);
        set_str("@nt", "@pull");
        let mr = get_str("@mr", "Random");
        let mu = rep(0, na);
        if (mr == "Uniform") mu = seq(1 / na, 1 - 1 / na, 0, na);
        else if (mr == "Close") mu = seq(0.4, 0.6, 0, na);
        else mu = rand(0, 1, na);
        mu = shuffle(mu);
        set_str(vec_to_str_line(round(mu, 2)), "@mus");
        let arms = [];
        let wh = int_sqrt(na);
        let lab = reshape(str_seq(1, na, 1), wh[0], wh[1]);
        arms.push({ type: "grid", mat: rep(0, wh[0], wh[1]), x0: 0, x1: na, y0: 0, y1: 1, c1: "white", c0: "black", txt: lab });
        scale_to_canvas(arms, bc);
        set_func(bc + "_mouse", mab_demo);
        set_state("custom", bc);
        two_paint(bc, arms);
        mab_demo([], [], 0, 0);
    }
    else if (type == "E") {
        for (let i = 1; i <= na; i++) mab_demo([], [], i);
    }
    else if (type == "R") mab_demo([], [], rand_int(1, na));
    else if (type == "B") {
        let ms = str_to_vec(get_str("@means"));
        if (ms.length == na) mab_demo([], [], arg_max(ms) + 1);
    }
    else if (type == "S") {
        let nt = get_num("@nt", 100);
        let method = get_str("@al");
        let eps = get_num("@eps", 0.1);
        set_str(nt, "@pull");
        if (method == "Greedy") {
            for (let i = 0; i < nt; i++) {
                if (rand() < eps) mab_demo_page("R");
                else mab_demo_page("B");
            }
        }
        else if (method == "EXP") {
            for (let i = 0; i < nt; i++) {
                if (i < eps * nt) mab_demo_page("R");
                else mab_demo_page("B");
            }
        }
        else {
            for (let i = 0; i < nt; i++) {
                mab_demo_page("B");
            }
        }
    }
}

export function mab_demo(objects, lines, arm = -1, n = -1) {
    let ai = arm;
    let ni = n;
    let na = get_num("@na", 3);
    if (arm < 0) {
        let mouse = lines[lines.length - 1];
        let grid = find_grid(objects, mouse);
        if (grid) {
            let pos = find_cell(grid, mouse);
            ai = flatten_index(pos, [grid.mat.length, grid.mat[0].length]) + 1;
        }
    }
    if (ni < 0) {
        let total = get_num("@pull", 1);
        ni = clamp(get_num("@arm", 1), 0, total);
        set_str(total - ni, "@pull");
    }
    let dis = get_str("@rd", "Gaussian");
    let sd = get_num("@var", 0.2);
    let mu = str_to_vec(get_str("@mus"));
    if (mu.length != na) {
        mab_demo_page();
        mab_demo(objects, lines, arm, n);
    }
    let txt = get_str("@data").trim();
    let data = txt ? str_to_mat_line(txt, false) : [];
    let di = 0;
    for (let i = 0; i < ni; i++) {
        if (dis == "Gaussian") di = rand_norm(mu[ai], sd);
        else di = rand(mu[ai] - sd, mu[ai] + sd);
        data.push([ai, clamp(round(di, 4), 0, 1)]);
    }
    let objs = [];
    let reward = 0;
    let ms = rep(1, na);
    let ns = rep(0, na);
    if (data.length) {
        let rows = class_to_rows(data, 0, na + 1);
        rows.splice(0, 1);
        reward = vec_sum(get_col(data, 1));
        ms = round(rows.map(ri => ri.length ? mean(ri) : 1), 4);
        ns = rows.map(ri => ri.length);
        objs = mat_to_points(data);
    }
    let ddx = 0.1;
    let ddy = 0.01;
    let cst = get_num("@ucb", 0.5);
    let ci = 0;
    let ucb = 0;
    let lcb = 0;
    for (let i = 0; i < na; i++) {
        objs.push({ type: "rect", x0: i + 1 - ddx, x1: i + 1 + ddx, y0: ms[i] - ddy, y1: ms[i] + ddy, color: "red" });
        if (ns[i] > 1) {
            ci = cst * Math.sqrt(2 * Math.log(data.length) / ns[i]);
            ucb = clamp(ms[i] + ci, -0.5, 1.5);
            lcb = clamp(ms[i] - ci, -0.5, 1.5);
            objs.push({ type: "rect", x0: i + 1 - ddx, x1: i + 1 + ddx, y0: ucb - 0.5 * ddy, y1: ucb + 0.5 * ddy, color: "blue" });
            objs.push({ type: "rect", x0: i + 1 - ddx, x1: i + 1 + ddx, y0: lcb - 0.5 * ddy, y1: lcb + 0.5 * ddy, color: "blue" });
        }
    }
    objs.push({ type: "rect", x0: 0, x1: na + 1, y0: -0.5, y1: 1.5 });
    for (let i = 1; i <= na; i++) objs.push({ type: "txt", x: i, y: -0.75, txt: "" + i });
    scale_to_canvas(objs, "@plot");
    two_paint("@plot", objs);
    set_str(mat_to_str_line(data), "@data");
    set_str(vec_to_str_line(ms), "@means");
    set_str(vec_to_str_line(ns), "@counts");
    set_str(reward, "@total");
    set_str(round(Math.max(...mu) * data.length - reward), "@regret");
}

/**
 * Split data into classes according to a col
 * @param {number[][]} x Numbers
 * @param {number} col Index column
 * @returns {any}
 */
export function class_to_rows(x = [[]], col = 0, nc = n_cat(get_col(x, col))) {
    let z = [];
    let y = x[0].length == 2 ? x.map(xi => xi[1 - col]) : get_col(x, col, true);
    for (let i = 0; i < nc; i++) z.push([[0]]);
    for (let i = 0; i < x.length; i++) z[x[i][col]].push(y[i]);
    for (let i = 0; i < nc; i++) z[i].splice(0, 1);
    return z;
}

/**
 * Factor into two integers that are the closest to the sqrt
 * @param {number} x The number
 * @returns {number[]}
 */
export function int_sqrt(x = 1) {
    let y = Math.abs(round(x, 0));
    let sq = Math.sqrt(y);
    let a = Math.floor(sq);
    let b = Math.ceil(sq);
    let div = 0;
    for (let i = 0; i < sq + 1; i++) {
        div = y / (a - i);
        if (Number.isInteger(div)) return [a - i, div];
        div = y / (b + i);
        if (Number.isInteger(div)) return [b + i, div];
    }
    return [x, 1];
}

/**
 * Set the sizes of the elements
 * @param {string|string[]} elem Element
 * @param {number|number[]} w Width
 * @param {number|number[]} h Height
 */
export function set_elem_size(elem = "", w = 0, h = 0) {
    if (is_vec(elem)) elem.forEach((ei, i) => set_elem_size(ei, get_i(w, i, 0), get_i(h, i, 0)));
    else {
        let el = get_elem(elem);
        if (Number(w) > 0) el.style.width = w + 'px';
        if (Number(h) > 0) el.style.height = h + 'px';
    }
}

export function car_demo_page(dir = "") {
    let canvas = "diag";
    let obj = get_canvas_objects(canvas);
    if (dir == "" || dir == "N" || !(obj || obj.length)) {
        set_elem_size(str_seq(0, 8, 1, "button_"), 100);
        let objects = [];
        let r = str_to_mat_line(get_str("@rm"));
        let n = r.length;
        let m = r[0].length;
        let dx = 1 / Math.max(n, m);
        let sg = str_to_vec(get_str("@ip"));
        if (sg.length != 2) sg = [0, 0];
        let s = flatten_index(sg, [n, m]);
        let floor = rep(0.01, n, m);
        let color = map_if(r, [-1, -0.2, 0, 0.2, 1], ["red", "blue", "white", "gray", "green"]);
        let x0 = dx * sg[0];
        let y0 = dx * sg[1];
        let x1 = dx + dx * sg[0];
        let y1 = dx + dx * sg[1];
        let q_fun = grid_q(n, m, true);
        let reward = grid_reward(r, false, true, -0.1);
        let tran = grid_transition(n, m, 0, false);
        let policy = q_policy(q_fun, 0, false);
        let car = { type: "car", name: "car", qdx: dx, qn: n, qm: m, x0: x0, y0: y0, z0: 0, x1: x1, y1: y1, z1: dx, rz: 1, color: "black", qq: q_fun, qr: reward, qs: s, qt: tran, qt0: s, qp: policy };
        objects.push({ type: "camera", x0: 0.5, y0: -0.75, z0: 1, x1: 0.5, y1: 0.5, z1: 0 });
        objects.push(...mat_to_bars(floor, { y_max: 1, c1s: color }));
        objects.push(car);
        set_func(canvas, car_demo);
        three_paint(canvas, objects);
        car_plot_q(car);
    }
    else {
        let cars = get_object_by_value(obj, "name", "car");
        if (cars.length) {
            let speed = 25;
            let car = cars[0];
            let dx = car.qdx;
            let qn = car.qn;
            let qm = car.qm;
            let max_x = dx * qn;
            let max_y = dx * qm;
            let pos = expected_position(car);
            if (dir == "L") {
                if (pos.x > dx) {
                    translate_object(car, -dx, 0, 0, speed);
                    //rotate_object(car, Math.PI / 2, 0);
                }
            }
            else if (dir == "R") {
                if (pos.x < max_x - dx) {
                    translate_object(car, dx, 0, 0, speed);
                    //rotate_object(car, Math.PI / 2, 0);
                }
            }
            else if (dir == "D") {
                if (pos.y > dx) {
                    translate_object(car, 0, -dx, 0, speed);
                    //rotate_object(car, Math.PI / 2, 0);
                }
            }
            else if (dir == "U") {
                if (pos.y < max_y - dx) {
                    translate_object(car, 0, dx, 0, speed);
                    //rotate_object(car, Math.PI / 2, 0);
                }
            }
            else if (dir == "I") {
                car.qs = next_state(-1, 0, car.qt, car.qt0);
                let pos = flatten_index(car.qs);
                translate_object(car, (pos[0] + 0.5) * dx, (pos[1] + 0.5) * dx, car.z, 0, true);
            }
            else if (dir == "A") {
                let px = [];
                let py = [];
                let dir = ud_lr_dir(2, true);
                let a = 0;
                let move = [0, 0];
                let dim = [qn, qm];
                let n = 0;
                let nt = get_num("@nt", qn * qm);
                let s = 0;
                car.qp = q_policy(car.qq, 0, false);
                for (let i = 0; i < nt; i++) {
                    a = rand_dist(car.qp[car.qs]);
                    s = car.qs;
                    car.qs = next_state(s, a, car.qt, car.qt0);
                    move = vec_add(flatten_index(s, dim), flatten_index(car.qs, dim), -1, 1);
                    if (move[0] == 0 && move[1] == 1) car_demo_page("U");
                    else if (move[0] == 0 && move[1] == -1) car_demo_page("D");
                    else if (move[0] == -1 && move[1] == 0) car_demo_page("L");
                    else if (move[0] == 1 && move[1] == 0) car_demo_page("R");
                }
            }
            else if (dir == "T") {
                let nt = get_num("@nt", qn * qm);
                let ni = get_num("@ni", 1);
                let gam = get_num("@dr", 0.9);
                let alp = get_num("@lr", 0.1);
                let eps = get_num("@eps", 0.1);
                let exp = q => q_eps_greedy(q, eps);
                car.qp = q_learning(car.qt, car.qr, nt, ni, car.qt0, gam, alp, false, exp, car.qq);
                car_plot_q(car);
                car_demo_page("I");
                car_demo_page("A");
            }
        }
    }
}

export function car_reward_page(input = "in", size = "sz", output = "out") {
    let type = get_str(input);
    let dims = str_to_vec(get_str(size));
    let n = dims[0];
    let m = n;
    if (dims.length > 1) m = dims[1];
    let goal = 5;
    let road = 1;
    let side = -1;
    let bad = -5;
    let r = zeros([n, m], road);
    if (type == "Road") {
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < m; j++) {
                if (i == 1 || i == n - 2 || j == 1 || j == m - 2) r[i][j] = road;
                else if (rand() < 0.9) r[i][j] = side;
                else r[i][j] = bad;
            }
        }
    }
    else if (type == "Maze") {
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i % 2 == 0 || j == 0 || j == n - 1) r[i][j] = road;
                else r[i][j] = bad;
            }
        }
    }
    else {
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < m; j++) {
                if (rand() < 0.5) r[i][j] = road;
                else if (rand() < 0.75) r[i][j] = side;
                else r[i][j] = bad;
            }
        }
    }
    if (type == "Goal" || type == "Maze") r[n - 1][m - 1] = goal;
    set_str(mat_to_str_line(r), output);
}

export function car_demo(obj = []) {
    let cars = get_object_by_value(obj, "name", "car");
    if (cars.length) {
        let car = cars[0];
    }
}

/**
 * Rescale a vector
 * @param {number[]} x The vector
 * @param {number[]} range The new range 
 * @param {number} nsi Value for neg infinity
 * @param {number} psi Value for pos infinity
 * @returns {number[]}
 */
export function rescale_vec(x = [], range = [0, 1], nsi = -1, psi = 2) {
    let os = ext(x, true);
    let list = [];
    for (let xi of x) {
        if (xi < os[0]) list.push(nsi);
        else if (xi > os[1]) list.push(psi);
        else list.push(scale_to(xi, os[0], os[1], range[0], range[1]));
    }
    return list;
}

export function car_plot_q(car = {}) {
    let canvas = "qf";
    let objects = [];
    let pos = [0, 0];
    let mat = [[0]];
    let ddx = car.qdx * 0.1;
    let ud = ud_lr_dir(2, true);
    let qf = [];
    for (let i = 0; i < car.qn; i++) {
        for (let j = 0; j < car.qm; j++) {
            mat = rep(3, 3, 3);
            qf = car.qq[flatten_index([i, j], [car.qn, car.qm])];
            qf = rescale_vec(qf, [0, 1], 2, 3);
            for (let k = 0; k < 5; k++) {
                pos = vec_add(ud[k], [1, 1]);
                mat[pos[0]][pos[1]] = qf[k];
            }
            objects.push(...mat_to_grid(mat, { x0: j * car.qdx + ddx, x1: (j + 1) * car.qdx - ddx, y0: i * car.qdx + ddx, y1: (i + 1) * car.qdx - ddx, color: ["gray", "green", "black", "white"] }));
        }
    }
    scale_to_canvas(objects, canvas);
    two_paint(canvas, objects);
}

/**
 * List of possible moves
 * @param {number} d The dimension
 * @param {boolean} stay Whether to add [0, 0, ...]
 * @returns {number[][]}
 */
export function ud_lr_dir(d = 2, stay = false) {
    let list = stay ? [rep(0, d)] : [];
    for (let i = 0; i < d; i++) {
        list.push(eye(d, i, -1));
        list.push(eye(d, i, 1));
    }
    return list;
}

/**
 * Compute the initial Q matrix
 * @param {number} n Rows
 * @param {number} m Columns
 * @param {boolean} stay Whether to stay 
 * @returns {number[][]}
 */
export function grid_q(n = 1, m = 1, stay = true) {
    let na = stay ? 5 : 4;
    let dir = ud_lr_dir(2, stay);
    let q = zeros([n * m, na]);
    let cur = 0;
    let pos = [0, 0];
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            cur = flatten_index([i, j], [n, m]);
            for (let k = 0; k < dir.length; k++) {
                pos = vec_add([i, j], dir[k]);
                if (!(is_between(pos[0], 0, n - 1) && is_between(pos[1], 0, m - 1))) q[cur][k] = Number.NEGATIVE_INFINITY;
            }
        }
    }
    return q;
}

/**
 * Compute the reward matrix
 * @param {number[][]} r Reward matrix
 * @param {boolean} arrive Whether reward after transition
 * @param {boolean} stay Whether there is a stay action
 * @param {number[][]|number} r0 Reward from staying
 * @returns {any}
 */
export function grid_reward(r = [[0]], arrive = false, stay = true, r0 = 0) {
    let n = r.length;
    let m = r[0].length;
    let nm = n * m;
    let cur = 0;
    let a0 = stay ? 1 : 0;
    let na = stay ? 5 : 4;
    let rw = arrive ? zeros([nm, na, nm]) : zeros([nm, na]);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            cur = flatten_index([i, j], [n, m]);
            for (let k = 0; k < nm; k++) {
                if (arrive) {
                    for (let l = 0; l < na; l++) rw[k][l][cur] = r[i][j];
                    if (stay) rw[k][0][cur] += get_ij(r0, i, j, 0);
                }
                else {
                    for (let l = 0; l < na; l++) rw[cur][l] = r[i][j];
                    if (stay) rw[cur][0] += get_ij(r0, i, j, 0);
                }
            }
        }
    }
    return rw;
}

/**
 * Compute the transition matrix
 * @param {number} n Rows
 * @param {number} m Columns
 * @param {number} p Probability to move
 * @param {boolean} wrap Whether to wrap 
 * @param {number[][]} step Possible directions to move 
 * @returns {any[][]}
 */
export function grid_transition(n = 1, m = 1, p = 0, wrap = false, step = ud_lr_dir(2, true)) {
    if (p) {
        let t = grid_transition(n, m, 0, wrap, step);
        let z = zeros([t.length, step.length, t.length]);
        for (let i = 0; i < t.length; i++) {
            for (let j = 0; j < step.length; j++) {
                z[i][j][i] = 1 - p;
                z[i][j][t[i][j]] = p;
            }
        }
        return z;
    }
    else {
        let t = zeros([n * m, 5]);
        let cur = 0;
        let nex = [];
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < m; j++) {
                cur = flatten_index([i, j], [n, m]);
                nex = ud_lr(cur, [n, m], wrap, step);
                t[cur] = nex;
            }
        }
        return t;
    }
}

/**
 * The epsilon greedy exploration method
 * @param {number[]} qs The q function at state s
 * @param {number} eps Probability of random action 
 * @returns {number}
 */
export function q_eps_greedy(qs = [], eps = 0.1) {
    if (rand() < eps) return rand_int(0, qs.length - 1);
    else return arg_max(qs, false, true);
}

/**
 * Q Learning
 * @param {number[][]|number[][][]} t Transition matrix
 * @param {number[][]|number[][][]} r Reward matrix 
 * @param {number} nt Horizon
 * @param {number} ni Episodes
 * @param {number|number[]} t0 Initial distribution
 * @param {number} gam Discount rate 
 * @param {number} alp Learning rate
 * @param {function} exp Exploration strategy
 * @param {boolean} sar_sa Whether to use SAR_SA
 * @param {number[][]} q The Q function
 * @returns {number[][][]}
 */
export function q_learning(t = [[[0]]], r = [[0]], nt = 1, ni = 1, t0 = rep(1 / t.length, t.length), gam = 1, alp = 0.1, sar_sa = false, exp = q_eps_greedy, q = zeros([t.length, t[0].length])) {
    let a = 0;
    let s = 0;
    let ap = 0;
    let sp = 0;
    for (let i = 0; i < ni; i++) {
        s = next_state(-1, 0, t, t0);
        a = exp(q[s]);
        for (let j = 0; j < nt; j++) {
            sp = next_state(s, a, t, t0);
            ap = sar_sa ? exp(q[sp]) : arg_max(q[sp], false, true);
            update_q(q, t, s, a, r[s][a], sp, ap, gam, alp);
            s = sp;
            a = ap;
        }
    }
    return q_policy(q, 0, false);
}

/**
 * Compute the policy based on the Q function
 * @param {number[][]} q The Q function 
 * @param {number} eps Probability to randomized
 * @param {boolean} det Whether to output a single (possibly random) action
 * @returns 
 */
export function q_policy(q = [[0]], eps = 0, det = true) {
    if (det) {
        let a = rep(0, q.length);
        for (let s = 0; s < q.length; s++) {
            if (eps == 0 || rand() > eps) a[s] = arg_max(q[s], false, true);
            else a[s] = rand_int(0, q[s].length - 1);
        }
        return a;
    }
    else {
        let na = q.map(qi => qi.length);
        let a = rep(0, q.length, na);
        let m = [];
        let total = 1 - eps;
        for (let s = 0; s < q.length; s++) {
            for (let i = 0; i < na[s]; i++) a[s][i] = eps / na[s];
            m = arg_max(q[s], true);
            for (let mi of m) a[s][mi] += total / m.length;
        }
        return a;
    }
}

/**
 * Update the Q function returns next state
 * @param {number[][]} q The Q table
 * @param {number[][]|number[][][]} t The transitions 
 * @param {number} s State 
 * @param {number} a Action 
 * @param {number[]|number} r Reward
 * @param {number} sp Next state
 * @param {number} ap Next action
 * @param {number} gam Discount rate
 * @param {number} alp Learning rate
 * @returns {number[][]}
 */
export function update_q(q = [[0]], t = [[[0]]], s = 0, a = 0, r = 0, sp = 0, ap = 0, gam = 1, alp = 0.1) {
    q[s][a] = q[s][a] + alp * (get_i(r, sp, 0) + gam * q[sp][ap] - q[s][a]);
    return q;
}

/**
 * Compute the next state
 * @param {number} s State
 * @param {number} a Action
 * @param {number[][]|number[][][]} t Transitions
 * @param {number|number[]} t0 Initial distribution
 * @returns {number}
 */
export function next_state(s = 0, a = 0, t = [[[0]]], t0 = rep(1 / t.length, t.length)) {
    if (s < 0) return is_vec(t0) ? rand_dist(t0) : t0;
    else {
        let prob = t[s][a];
        return is_vec(prob) ? rand_dist(prob) : prob;
    }
}

// TODO change Math.pow to **

/**
 * Compute the expected position after the animations
 * @param {object} o Object
 * @returns {object}
 */
export function expected_position(o) {
    let out = { x: o.x + o.tx, y: o.y + o.ty, z: o.z + o.tz };
    for (let dx of o.wtx) out.x += dx;
    for (let dy of o.wty) out.y += dy;
    for (let dz of o.wtz) out.z += dz;
    return out;
}

/**
 * Translate object by (dx, dy, dz)
 * @param {object} obj The object 
 * @param {number|number[]} dx Change in x
 * @param {number|number[]} dy Change in y
 * @param {number|number[]} dz Change in z
 * @param {number} n Number of step if animation
 * @param {boolean} abs Whether the positions are absolute
 * @returns {any}
 */
export function translate_object(obj, dx = 0, dy = 0, dz = 0, n = 1, abs = false) {
    if (is_vec(dx) || is_vec(dy) || is_vec(dz)) {
        let nn = Math.max(is_vec(dx) ? dx.length : 1, is_vec(dy) ? dy.length : 1, is_vec(dz) ? dz.length : 1);
        let len = 0;
        let ddx = 0;
        let ddy = 0;
        let ddz = 0;
        for (let i = 0; i < nn; i++) {
            ddx = get_i(dx, i, 0);
            ddy = get_i(dy, i, 0);
            ddz = get_i(dz, i, 0);
            len += norm([ddx, ddy, ddz]);
            obj.wtx.push(ddx);
            obj.wty.push(ddy);
            obj.wtz.push(ddz);
        }
        obj.dta = len / n;
    }
    else if (abs) translate_object(obj, dx - obj.x, dy - obj.y, dz - obj.z, n);
    else if (n <= 1) {
        obj.x += dx;
        obj.y += dy;
        obj.z += dz;
        obj.x0 += dx;
        obj.y0 += dy;
        obj.z0 += dz;
        obj.x1 += dx;
        obj.y1 += dy;
        obj.z1 += dz;
        obj.xc += dx;
        obj.yc += dy;
        obj.zc += dz;
        obj.up = true;
    }
    else {
        if (obj.tx || obj.ty || obj.tz) {
            obj.wtx.push(dx);
            obj.wty.push(dy);
            obj.wtz.push(dz);
        }
        else {
            let len = norm([dx, dy, dz]) / n;
            obj.dta = len;
            obj.tx += dx;
            obj.ty += dy;
            obj.tz += dz;
        }
    }
}

/**
 * Rotate an object
 * @param {object} obj The object
 * @param {number|number[]} dr Rotation angle
 * @param {number} n Number of step if animation
 * @param {number} rx Rotation axis x
 * @param {number} ry Rotation axis y
 * @param {number} rz Rotation axis z
 */
export function rotate_object(obj, dr = 0, n = 1, rx = obj.rx, ry = obj.ry, rz = obj.rz) {
    if (is_vec(dr)) obj.wr1.push(...dr);
    else if (n <= 1) {
        obj.rt1 += dr;
        obj.up = true;
    }
    else {
        if (obj.rt1) obj.wr1.push(dr);
        else {
            let len = dr / n;
            obj.dra = len;
            obj.rt1 = dr;
        }
    }
}

/**
 * Scale an object
 * @param {object} obj The object
 * @param {number|number[]} dx Scale x
 * @param {number|number[]} dy Scale y
 * @param {number|number[]} dz Scale z
 * @param {number} n Number of step if animation
 */
export function scale_object(obj, dx = 0, dy = 0, dz = 0, n = 1) {
    if (is_vec(dx) || is_vec(dy) || is_vec(dz)) {
        obj.wsx = dx;
        obj.wsy = dy;
        obj.wsz = dz;
    }
    else if (n <= 1) {
        obj.sx *= dx;
        obj.sy *= dy;
        obj.sz *= dz;
        obj.up = true;
    }
    else {
        let len = norm([dx, dy, dz]) / n;
        obj.dsa = len;
        obj.sx = dx;
        obj.sy = dy;
        obj.sz = dz;
    }
}

export function drone_demo_page() {

}

export function h_cluster_demo_page() {

}

export function k_means_demo__page() {

}

export function pca_demo() {

}

export function pca_demo_page() {

}

export function rps_demo_page(t = "") {
    let your = ["@pr", "@pp", "@ps"];
    let out = "_out";
    let s = your.map(yi => get_num(yi, 0));
    s = fix_round(normalize_sum(s, 1), 1, 2);
    s.forEach((si, i) => set_str(round(si, 2), your[i]));
    s.forEach((si, i) => set_str(round(si * 100, 2), your[i] + out));
    let my = ["@opr", "@opp", "@ops"];
    let ms = [0, 0, 0];
    if (t == "rs") ms = rand(0, 1, 3);
    else if (t == "br") {
        let arg = arg_max(s, true);
        arg = arg.map(ai => (ai + 1) % 3);
        arg.forEach(ai => ms[ai] = 1);
    }
    else {
        for (let i = 0; i < 3; i++) ms[i] = get_num(my[i], 0);
    }
    ms = fix_round(normalize_sum(ms, 1), 1, 2);
    ms.forEach((si, i) => set_str(round(si, 2), my[i]));
    ms.forEach((si, i) => set_str(round(si * 100, 2), my[i] + out));
    if (t == "") {
        let names = ["R", "P", "S"];
        let players = ["You win", "You tie", "You lose"];
        let n = get_num("@n", 100);
        let a1 = 0;
        let a2 = 0;
        let seq = "";
        let winner = 0;
        let count = rep(0, 3);
        let mat = rep(0, 3, 3);
        for (let i = 0; i < n; i++) {
            a1 = rand_dist(s);
            a2 = rand_dist(ms);
            mat[a1][a2]++;
            winner = (a1 == a2 ? 1 : ((a1 + 1) % 3 == a2 ? 0 : 2));
            count[winner]++;
            if (i < 100) seq += "(" + names[a1] + ", " + names[a2] + ") -> " + players[winner] + "\n";
        }
        let obj = mat_to_bar_chart_three(mat);
        scale_to_canvas(obj, "@plot");
        //three_paint("@plot", obj);
        set_str(seq, "@stats");
        set_str(count, ["@ws", "@ts", "@ls"]);
    }
}

export function tic_demo_page(move = "") {
    let canvas = "board";
    if (!move) {
        let obj = [{ type: "grid", board: rep("", 3, 3), cts: false, stroke: "black", mat: rep(0, 3, 3), x0: 0, y0: 0, x1: 1, y1: 1, dx0: 0.05, dy0: 0.05 }];
        scale_to_canvas(obj, canvas);
        set_func(canvas + "_mouse", tic_demo);
        set_state("custom", canvas);
        two_paint(canvas, obj);
    }
    else {
        let obj = get_canvas_objects(canvas);
        let grid = get_object_by_type(obj, "grid", true);
        if (grid) {
            let board = grid.board;
            let empty = [];
            for (let i = 0; i < board.length; i++) {
                for (let j = 0; j < board[i].length; j++) {
                    if (!board[i][j]) empty.push([i, j]);
                }
            }
            if (empty.length) {
                let rand = rand_elem(empty);
                tic_demo(obj, [{ x: 0, y: 0 }], rand);
                refresh_paint(canvas);
            }
        }
    }
}

export function tic_demo(object, line, index = [-1, -1]) {
    let point = line[line.length - 1];
    let check = index[0] >= 0 && index[1] >= 0;
    let grid = check ? get_object_by_type(object, "grid", true) : find_grid(object, point);
    if (grid) {
        let board = grid.board;
        let ij = check ? index : find_cell(grid, line[line.length - 1]);
        if (!board[ij[0]][ij[1]]) {
            let pos = pos_cell(grid, ij);
            let player = get_str("@xo");
            object.push({ type: "text", txt: player, x: pos.x, y: pos.y, dx: pos.dx, dy: pos.dy });
            board[ij[0]][ij[1]] = player;
            set_str(player == "X" ? "O" : "X", "@xo");
        }
    }
}

export function demo_demo_page() {

}

export function sales_demo_page() {

}

export function short_demo_page() {

}

export function bird_demo_page() {

}
export function vec_to_arm(ang = [0, 0, 0], len = [1, 1, 1], base = [0, 0, 0], thick = 0.01, color = "black") {
    let obj = [];
    let pos = arm_position(ang, len, base);
    let n = pos.length;
    for (let i = 0; i < n - 2; i++) {
        if (i > 0) obj.push({ type: "sphere", name: "base" + i, x: pos[i][0], y: pos[i][1], z: pos[i][2], r: thick * 2, c1: color });
        else obj.push({ type: "tube", name: "base" + i, x0: pos[i][0], y0: pos[i][1], z0: pos[i][2] - thick, x1: pos[i][0], y1: pos[i][1], z1: pos[i][2] + thick, t0: 4 * thick, c1: color });
        obj.push({ type: "tube", name: "arm" + i, x0: pos[i][0], y0: pos[i][1], z0: pos[i][2], x1: pos[i + 1][0], y1: pos[i + 1][1], z1: pos[i + 1][2], t0: (i < n - 3 ? 1 : 0.5) * thick, c1: color });
    }
    obj.push({ type: "tube", name: "arm" + (n - 1), x0: pos[n - 3][0], y0: pos[n - 3][1], z0: pos[n - 3][2], x1: pos[n - 1][0], y1: pos[n - 1][1], z1: pos[n - 1][2], t0: 0.5 * thick, c1: color });
    return obj;
}

export function arm_demo_page() {
    let obj = [];
    let n = get_num("@n", 3);
    let len = rep(1, n + 2);
    let ang = rep(0, n + 2);
    let base = rep(0, 3);
    for (let i = 0; i < n + 2; i++) len[i] = get_num("@len" + i, 1);
    let la = vec_sum(len);
    let thick = 0.05;
    obj.push({ type: "camera", x0: la, y0: la, z0: la * 2 });
    obj.push({ type: "line", x0: -la, x1: la, arrow: true, t0: thick, c1: "black" });
    obj.push({ type: "line", y0: -la, y1: la, arrow: true, t0: thick, c1: "black" });
    obj.push({ type: "line", z0: -la, z1: la, arrow: true, t0: thick, c1: "black" });
    obj.push(...vec_to_arm(ang, len, base, thick * 2, "blue"));
    let r = rand_sphere([0, 0, len[0]], la - len[0] - len[n + 1]);
    obj.push({ type: "sphere", x: r[0], y: r[1], z: r[2], r: 0.1, c1: "red" })
    arm_demo(obj);
    set_func("plot", arm_demo);
    three_paint("plot", obj);
}

export function arm_demo(obj = []) {
    let check = false;
    if (check) {
        let arm = get_object_by_type(obj, "arm");
        if (arm[0]) {
            let n = get_num("@n", 3);
            let ang = rep(0, n + 2);
            for (let i = 0; i < n + 2; i++) ang[i] = get_num("@ang" + i, 0);
        }
    }
}

export function arm_position(ang = [0, 0, 0], len = [1, 1, 1], base = [0, 0, 0]) {
    let list = [];
    let cur = base;
    list.push([...cur]);
    cur[2] += len[0];
    list.push([...cur]);
    for (let i = 1; i < len.length - 1; i++) {
        cur[0] += len[i] * Math.sin(ang[i]) * Math.cos(ang[0]);
        cur[1] += len[i] * Math.sin(ang[i]) * Math.sin(ang[0]);
        cur[2] += len[i] * Math.cos(ang[i]);
        list.push([...cur]);
    }
    let n = len.length - 1;
    let pt = [0, 0, 0];
    pt[0] = cur[0] + len[n] * Math.sin(Math.PI / 4) * Math.cos(ang[n]);
    pt[1] = cur[1] + len[n] * Math.sin(Math.PI / 4) * Math.sin(ang[n]);
    pt[2] = cur[2] + len[n] * Math.cos(Math.PI / 4);
    list.push([...pt]);
    pt[0] = cur[0] + len[n] * Math.sin(-Math.PI / 4) * Math.cos(ang[n]);
    pt[1] = cur[1] + len[n] * Math.sin(-Math.PI / 4) * Math.sin(ang[n]);
    pt[2] = cur[2] + len[n] * Math.cos(-Math.PI / 4);
    list.push([...pt]);
    return list;
}

export function boi_demo_page() {
    let obj = [];
    obj.push({ type: "camera", x0: 1.5, y0: 2.5, z0: 1.5 });
    obj.push({ type: "line", x0: -1, y0: -1, z0: -1, x1: 1, y1: -1, z1: -1, arrow: true, c1: "black" });
    obj.push({ type: "line", x0: -1, y0: -1, z0: -1, x1: -1, y1: 1, z1: -1, arrow: true, c1: "black" });
    obj.push({ type: "line", x0: -1, y0: -1, z0: -1, x1: -1, y1: -1, z1: 1, arrow: true, c1: "black" });
    let n = clamp(get_num("@pop", 100), 1, 100);
    let it = clamp(get_num("@pif", 1), 1, n);
    set_str(n, "@pop");
    set_str(it, "@pif");
    let dr = get_num("@rec", 7) * 100;
    let ir = get_num("@inf", 75) / 100;
    let vr = get_num("@eff", 50) / 100;
    let pv = get_num("@vax", 25) / 100;
    let dt = get_num("@det", 1) / 100;
    let vax = rand_subset(seq(0, n - 1, 1), Math.floor(n * pv));
    let col = "";
    let vx = false;
    for (let i = 0; i < n; i++) {
        vx = vax.includes(i);
        col = i < it ? "red" : (vx ? "blue" : "green");
        obj.push({ type: "sphere", name: "" + i, x: rand(-1, 1), y: rand(-1, 1), z: rand(-1, 1), v: unit_vec(rand(0, 1, 3)), r: 0.02, c1: col, cd: i < it ? dr : 0, md: dr, vx: vx, ir: vx ? vr : ir, tr: dt });
    }
    set_func("plot", boi_demo);
    three_paint("plot", obj);
    let x = rep(0, 100, 3);
    x[0] = [n - it, it, 0];
    set_data("x", x);
    let bar = mat_to_line_plot(seq(0, 99, 1), transpose(x), { sp: "-", c0: ["green", "red", "black"] });
    scale_to_canvas(bar, "diagram");
    two_paint("diagram", bar);
}

export function boi_demo(obj = []) {
    let sphere = get_object_by_type(obj, "sphere");
    let camera = get_object_by_type(obj, "camera");
    let me = clamp(get_num("@me", 0), 0, sphere.length - 1);
    let s, sp;
    let nh = 0;
    let ni = 0;
    let nd = 0;
    let day = 1;
    if (sphere[0].day) day = sphere[0].day;
    else sphere[0].day = 1;
    sphere[0].day++;
    for (let i in sphere) {
        s = sphere[i];
        s.cd = Math.max(s.cd - 1, 0);
        if (day % 100 == 0 && s.c1 == "red" && rand() < s.tr) {
            s.c1 = "black";
            s.obj.visible = false;
        }
        if (s.cd == 0 && s.c1 == "red") {
            s.c1 = s.vx ? "blue" : "green";
            s.upc = true;
            nh++;
        }
        else if (s.c1 == "red") ni++;
        else if (s.c1 == "black") nd++;
        else nh++;
        if (s.c1 != "black") {
            if (s.x - s.r < -1) s.v[0] = 1;
            else if (s.x + s.r > 1) s.v[0] = -1;
            if (s.y - s.r < -1) s.v[1] = 1;
            else if (s.y + s.r > 1) s.v[1] = -1;
            if (s.z - s.r < -1) s.v[2] = 1;
            else if (s.z + s.r > 1) s.v[2] = -1;
            for (let j in sphere) {
                if (j != i) {
                    sp = sphere[j];
                    if (dist([s.x, s.y, s.z], [sp.x, sp.y, sp.z]) <= 2 * s.r) {
                        if (s.c1 == "red" && sp.c1 == "green") {
                            if (rand() < sp.ir) {
                                sp.c1 = "red";
                                sp.cd = sp.md;
                                s.upc = true;
                            }
                        }
                        s.v = unit_vec([s.x - sp.x, s.y - sp.y, s.z - sp.z]);
                    }
                }
            }
        }
        else s.v = [0, 0, 0];
        if (s.obj) s.obj.lookAt(s.y + s.v[1], s.z + s.v[2], s.x + s.v[0]);
        s.up = true;
    }
    if (sphere[me].vx) set_str("Yes", "@mev");
    else set_str("No", "@mev");
    if (sphere[me].c1 == "black") set_str("Dead", "@mes");
    else if (sphere[me].c1 == "red") set_str("Infected", "@mes");
    else set_str("Healthy", "@mes");
    set_str([nh, ni, nd], ["@c0", "@c1", "@c2"]);
    set_str(normalize_sum([nh, ni, nd], 1), ["@p0", "@p1", "@p2"]);
    if (day % 100 == 0 && day < 10000) {
        let x = get_data("x");
        x[day / 100] = [nh, ni, nd];
        set_data("x", x);
        let bar = mat_to_line_plot(seq(0, 99, 1), transpose(x), { sp: "-", c0: ["green", "red", "black"] });
        scale_to_canvas(bar, "diagram");
        two_paint("diagram", bar);
    }
    for (let i in sphere) {
        s = sphere[i];
        s.x += s.v[0] * 0.02;
        s.y += s.v[1] * 0.02;
        s.z += s.v[2] * 0.02;
    }
}

/**
 * List of permutations
 * @param {any[]|number} x The list
 * @return {any[][]}
 */
export function list_perm(x = [0]) {
    if (!is_vec(x)) return list_perm(seq(0, x - 1, 1));
    let y = [];
    for (let i = 0; i < x.length; i++) {
        let rest = list_perm(x.slice(0, i).concat(x.slice(i + 1)));
        if (!rest.length) y.push([x[i]]);
        else {
            for (let j = 0; j < rest.length; j++) y.push([x[i]].concat(rest[j]));
        }
    }
    return y;
}

/**
 * List of subset permutations
 * @param {any[]|number} x The list
 * @param {number} n Number of repeats
 * @return {any[][]}
 */
export function list_sub_perm(x = [0], n = len(x), i = 1, y = add_level(x)) {
    if (!is_vec(x)) return list_sub_perm(seq(0, x - 1, 1), n);
    if (i >= n) return y;
    else {
        let z = [];
        for (let xi of x) {
            for (let yi of y) z.push([xi, ...yi]);
        }
        return list_sub_perm(x, n, i + 1, z);
    }
}

/**
 * List all combinations, subsets of a of size k
 * @param {number|any[]} arr The array 
 * @param {number} r The size
 * @returns {any[][]}
 */
export function list_comb(arr = [], r = 2, n = len(arr), index = 0, data = rep(0, r), i = 0, output = []) {
    if (!is_vec(arr)) return list_comb(seq(0, arr - 1, 1), r);
    if (index == r) output.push(clone(data));
    else {
        if (i >= n) return output;
        data[index] = arr[i];
        list_comb(arr, r, n, index + 1, data, i + 1, output);
        list_comb(arr, r, n, index, data, i + 1, output);
    }
    return output;
}

/**
 * Compute the length if it is a vector
 * @param {any} x The list or singleton
 * @return {number}
 */
export function len(x = []) {
    if (is_vec(x)) return x.length;
    else return 1;
}

/**
 * Add [] on each element of x
 * @param {any} x The list or singleton
 * @return {any[]}
 */
export function add_level(x = []) {
    if (is_mat(x)) return x.map(xi => add_level(xi));
    else if (is_vec(x)) return x.map(xi => [xi]);
    else return [x];
}

/**
 * Add a column and row name
 * @param {any[][]} x The matrix
 * @param {any[]} r Row names 
 * @param {any[]} c Col names
 * @param {any} cr Top left corner
 * @return {string[][]}
 */
export function aug_mat(x = [[0]], r = seq(0, x.length - 1, 1), c = seq(0, x[0].length - 1, 1), cr = "") {
    let nr = x.length;
    let nc = x[0].length;
    let str = rep("", nr + 1, nc + 1);
    str[0][0] = cr;
    for (let i = 0; i < nr; i++) str[i + 1][0] = r[i];
    for (let i = 0; i < nc; i++) str[0][i + 1] = c[i];
    for (let i = 0; i < nr; i++) {
        for (let j = 0; j < nc; j++) str[i + 1][j + 1] = x[i][j];
    }
    return str;
}

export function eqm_test() {
    // let pr = [1/3, 2/3];
    // let r = [[6, 2], [0, 2]]; // [[state 1 rewards], [state 2 rewards]]
    // let sn = [1, 2];
    // let an = ["a", "b"];
    // let s = "";
    // let ns = r.length;
    // let na = r[0].length;
    // let nr = Math.pow(ns, ns);
    // let nc = Math.pow(na, ns);
    // let p = zero_mat(nr, nc);
    // let cs = list_combo(na, ns);
    // let rs = list_combo(ns, ns);
    // let nu = [];
    // let pi = [];
    // for (let i = 0; i < nr; i++) {
    //     for (let j = 0; j < nc; j++) {
    //         nu = rs[i];
    //         pi = cs[j];
    //         p[i][j] = 0;
    //         for (let k = 0; k < ns; k++) p[i][j] += pr[k] * r[k][pi[nu[k]]];
    //     }
    // }
    // let rn = cs.map(csi => csi.map(csij => sn[csij]).join("-"));
    // let cn = rs.map(rsi => rsi.map(rsij => an[rsij]).join("-"));
    // s += mat_to_str_line(transpose(aug_mat(p, rn, cn, "nu \\ pi")), 2);
    // set_str(s, "output");

    let pr = [0.5, 0.5];
    let r = [[[[4, 4], [0, 0]], [[0, 0], [4, 4]]], [[[0, 0], [2, 2]], [[2, 2], [0, 0]]]];
    let sn = [1, 2];
    let an = ["a", "b"];
    let bn = ["a", "b"];
    let s = "";
    let ns = r.length;
    let na = r[0].length;
    let nb = r[0][0].length;
    let nr = Math.pow(ns, ns);
    let nc = Math.pow(na, ns);
    let nd = Math.pow(nb, ns);
    let p = zeros([nr, nc, nd, 2], 0);
    let cs = list_sub_perm(na, ns);
    let ds = list_sub_perm(nb, ns);
    let rs = list_sub_perm(ns, ns);
    let nu = [];
    let pia = [];
    let pib = [];
    let rr = [];
    for (let i = 0; i < nr; i++) {
        for (let j = 0; j < nc; j++) {
            for (let k = 0; k < nd; k++) {
                nu = rs[i];
                pia = cs[j];
                pib = ds[k];
                p[i][j][k] = [0, 0];
                for (let l = 0; l < ns; l++) {
                    rr = r[l][pia[nu[l]]][pib[nu[l]]];
                    p[i][j][k][0] += pr[l] * rr[0];
                    p[i][j][k][1] += pr[l] * rr[1];
                }
            }
        }
    }
    let cn = cs.map(csi => csi.map(csij => an[csij]).join("-"));
    let dn = ds.map(dsi => dsi.map(rsij => bn[rsij]).join("-"));
    let rn = rs.map(rsi => rsi.map(rsij => sn[rsij]).join("-"));
    let pn = zeros([nr, nc, nd], "");
    for (let i = 0; i < nc; i++) {
        for (let j = 0; j < nc; j++) {
            for (let k = 0; k < nd; k++) pn[i][j][k] = "(" + round(p[i][j][k][0], 4) + ", " + round(p[i][j][k][1], 4) + ")";
        }
        s += "nu = " + rn[i] + "\n";
        s += mat_to_str_line(transpose(aug_mat(pn[i], cn, dn, "pia \\ pib")));
        s += "\n\n";
    }
    set_str(s, "output");
    //let obj = [];
    //obj.push({ type: "axis", x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1, color: ["red", "green", "blue"] });
    //obj.push({ type: "triangle", x0: 0.1, y0: 0.1, z0: 0.1, x1: 0.9, y1: 0.1, z1: 0.5, x2: 0.1, y2: 0.9, z2: 1, color: "black" });
    //obj.push({ type: "triangle", x0: 0.9, y0: 0.9, z0: 0.1, x1: 0.1, y1: 0.9, z1: 1, x2: 0.9, y2: 0.1, z2: 0.5, color: "yellow" });
    //obj.push({ type: "sphere", x: 0.1, y: 0.1, z: 0.1, r: 0.02, color: "red" });
    //obj.push({ type: "sphere", x: 0.9, y: 0.1, z: 0.5, r: 0.02, color: "green" });
    //obj.push({ type: "sphere", x: 0.1, y: 0.9, z: 1, r: 0.02, color: "blue" });
    //obj.push({type: "sphere", x: 0, y: 0, z: 1, r: 0.01, color: "blue"});
    //obj.push({type: "sphere", x: 1, y: 1, z: 1, r: 0.01, color: "yellow"});
    //obj.push({type: "plane", wx: 1, wy: 1, wz:1, b: 0, color: "black"});
    //obj.push({type: "line", x0: 1, y0: 1, z0: 1, x1: 0.5, y1: 0.5, z1: 0.5, color: "black", arrow: true});
    //obj.push({type: "line", x0: 0, y0: 0, z0: 0, x1: -1, y1: -1, z1: -1, color: "brown", arrow: true});
    //three_paint("plot", obj);
    //let s = "";
    //for (let i = 0; i < 30; i++) s += rand_elem(["R", "P", "S"]);
    //set_str(s, "output");
}

export function fun() {
    let x = rand(0, 1);
    let y = function () {
        console.log(x);
    };
    set_func("check", y);
}

/**
 * Linear regression
 * @param {number[]} y Label
 * @param {number[]|number[][]} x Input
 * @param {boolean} inter Intercept
 * @return {number[]}
 */
export function regress(y = [], x = [], inter = true) {
    if (is_mat(x)) return mat_mul(inv(mat_mul(transpose(x), x)), mat_mul(transpose(x), y));
    else if (inter) {
        let bet = cov(x, y) / variance(x);
        let alp = mean(y) - bet * mean(x);
        return [alp, bet];
    }
    else {
        let bet = vec_dot(x, y) / vec_dot(x, x);
        return [0, bet];
    }
}

/**
 * Compute the lagged time series
 * @param {number[]} x Time series
 * @param {number} l Time lag
 * @param {number} total Total lag used to shorten time series length
 * @return {number[]}
 */
export function lag(x = [], l = 0, total = 1) {
    let y = [];
    let n = Math.max(x.length - total, 0);
    for (let i = 0; i < n; i++) y.push(x[i + l]);
    return y;
}

/**
 * Auto-correlation function estimation
 * @param {number[]} x Time series
 * @param {number} l Time lag
 * @param {boolean} sample Whether to use sample covariance
 * @return {number}
 */
export function acf(x = [], l = 1, sample = false) {
    return cov(lag(x, 0, l), lag(x, l, l), sample) / variance(x, sample);
}

export function class_mean(x = [], y = [], n = ele_max(y) - ele_min(y) + 1) {
    let m = rep(0, n);
    let s = rep(0, n);
    let c = rep(0, n);
    let ind = 0;
    for (let i = 0; i < x.length; i++) {
        ind = clamp(Math.round(y[i]), 0, n - 1);
        s[ind] += x[i];
        c[ind]++;
    }
    return s.map((si, i) => c[i] ? si / c[i] : 0);
}

export function range(n = 1, zero = true) {
    return zero ? seq(0, n - 1, 1) : seq(1, n, 1);
}

export function outliers(x = []) {
    let qs = quartiles(x, true);
    return x.filter(xi => xi < qs[0] || xi > qs[4]);
}

export function quartiles(x = [], max = false) {
    let qs = quantiles(x);
    if (!max) return qs;
    else return [qs[0] - 1.5 * (qs[2] - qs[0]), qs[0], qs[1], qs[2], qs[2] + 1.5 * (qs[2] - qs[0])];
}

export function quantiles(x = [], list = [25, 50, 75]) {
    let n = x.length;
    let s = sort(x, true);
    let q = [];
    let c = 0;
    let k = 0;
    let f = 0;
    for (let i of list) {
        c = i / 100 * (n + 1);
        k = Math.floor(c);
        f = c - k
        q.push(s[c] + f * (s[c + 1] - s[c]));
    }
    return q;
}

export function support(p = [1, 0, 0]) {
    let i = 1;
    let q = [];
    for (let j = 0; j < p.length; j++) {
        if (p[j] > 0) {
            q.push(i);
            i++;
        }
        else q.push(0);
    }
    return q;
}

export function support_size(p = [1, 0, 0]) {
    return p.reduce((s, pi) => s + (pi > 0 ? 1 : 0), 0);
}

export function e_rps(p = [1, 0, 0], q = [1, 0, 0], b = 1) {
    let np = p.length;
    let nq = q.length;
    let kp = support_size(p);
    let kq = support_size(q);
    let ip = support(p);
    let iq = support(q);
    let r = zeros([np, nq]);
    let c = Number.POSITIVE_INFINITY;
    if (kp == kq) {
        if (kp == 1) c = 0;
        else {
            for (let i = 0; i < np; i++) {
                for (let j = 0; j < nq; j++) {
                    if (ip[i] && iq[j] && (ip[i] - 1 == (iq[j]) % kp || ip[i] - 1 == (iq[j] + 1) % kp)) c = Math.min(c, p[i] * q[j]);
                }
            }
        }
    }
    for (let i = 0; i < np; i++) {
        for (let j = 0; j < nq; j++) {
            if (kp == kq && ip[i] && iq[j]) {
                if (p[i] == 0) console.log(p, i);
                else if (q[j] == 0) console.log(q, j);
                if (ip[i] - 1 == (iq[j]) % kp) r[i][j] = c * b / (p[i] * q[j]);
                else if (ip[i] - 1 == (iq[j] + 1) % kp) r[i][j] = -c * b / (p[i] * q[j]);
            }
            else if (ip[i]) r[i][j] = b;
            else if (iq[j]) r[i][j] = -b;
        }
    }
    return r;
}

export function test() {
    //e_rps(rep(0, 8), rep(0, 8), 6);
    //console.log(quartiles([6, 7, 15, 36, 39, 40, 41, 42, 43, 47, 49]));
    //console.log(quartiles([7, 15, 36, 39, 40, 41]));

    // tt_run(1);
    // let ck = [];
    // let n = 4;
    // for (let i = 0; i < n; i++) {
    //     for (let j = 0; j < n; j++) {
    //         ck = [];
    //         for (let k = 0; k < n; k++) {
    //             if (j > i) {
    //                 if (k > i && k < j - 1) ck.push("" + k + ((k + 1) % n));
    //                 else if (k >= j) ck.push("" + k + ((k + 2) % n));
    //                 else if (k <= i) ck.push("" + (k - 2 + n) % n + (k));
    //             }
    //             //else if (j < i) {
    //             //    if (k < j || k > i) ck.push("" + k + ((k + 2) % n));
    //             //    else if (k > j && k < i) ck.push("" + k + ((k + 1) % n));
    //             //}
    //         }
    //         console.log(i, j, ck);
    //     }
    // }
}

export function norm_max_page() {
    let bd = 1;
    let pd = 1;
    let np = get_num("@np", 20);
    let sp = get_num("@sp", 0.03);
    let pts = rand(-bd, bd, np, 2);
    let sph = rep(0, np, 3);
    let obj = [];
    let x = 0;
    let y = 0;
    let z = 0;
    let xy = 0;
    for (let i in pts) {
        x = pts[i][0];
        y = pts[i][1];
        z = class_to_color((x * x + y * y) / (2 * bd * bd), ["green", "blue"]);
        obj.push({ type: "sphere", ind: i, name: "pt", x: x, y: y, z: 0, r: sp * 0.8, c1: "red" });
        obj.push({ type: "sphere", ind: i, name: "po", x: x, y: y, z: 0, r: sp, c1: z });
        obj.push({ type: "sphere", ind: i, name: "pj", x: x, y: y, z: 0, r: sp, c1: z });
        obj.push({ type: "sphere", name: "sp", x: 0, y: 0, z: -1, r: sp * 0.1, c0: "lightgray" });
        obj.push({ type: "plane", name: "tp", x: 0, y: 0, z: 0, wx: 0, wy: 0, wz: 1, b: 0, sx: 2 * bd, sy: 2 * bd, c1: "lightgray" });
        obj.push({ type: "plane", name: "bp", x: 0, y: 0, z: 0, wx: 0, wy: 0, wz: 1, b: 0, sx: 2 * bd, sy: 2 * bd, c1: "lightgray" });
    }
    let ts = -1;
    let tp = -1;
    let tc = -1;
    let s = -10;
    let p = -10;
    let c = -10;
    let r = 0;
    let rt = 0;
    let sz = 0;
    let pt = [];
    let pj = [];
    let ip = 0;
    let cpt = {};
    let cpj = {};
    let pl = {};
    let pp = {};
    let move = function (obj) {
        ts = get_num("@sphere", 0);
        tp = get_num("@plane", 0);
        tc = get_num("@circle", 0);
        if (ts != s || tp != p || tc != c) {
            s = ts;
            p = tp;
            c = tc;
            pt = get_object_by_value(obj, "name", "pt");
            pj = get_object_by_value(obj, "name", "pj");
            pl = get_object_by_value(obj, "name", "bp", true);
            pp = get_object_by_value(obj, "name", "sp", true);
            r = 1 / ts - 1;
            if (ts == 0) {
                for (let i of pt) {
                    ip = i.ind;
                    cpt = get_object_by_value(pj, "ind", ip, true);
                    cpt.x = pts[ip][0];
                    cpt.y = pts[ip][1];
                    cpt.z = 0;
                    cpt.up = true;
                }
                pl.dx = bd;
                pl.dy = bd;
                pl.up = true;
                set_str("Inf", "@vs")
            }
            else {
                sz = bd;
                for (let i of pt) {
                    ip = i.ind;
                    x = pts[ip][0];
                    y = pts[ip][1];
                    rt = 4 * r * r / (x * x + y * y + 4 * r * r);
                    cpt = get_object_by_value(pt, "ind", ip, true);
                    cpj = get_object_by_value(pj, "ind", ip, true);
                    cpt.x = x * rt;
                    cpt.y = y * rt;
                    cpt.z = (1 - rt) * (- 2 * r);
                    cpt.up = true;
                    cpj.x = cpt.x * (- 2 * r / cpt.z);
                    cpj.y = cpt.y * (- 2 * r / cpt.z);
                    cpj.z = -2 * r;
                    cpj.up = true;
                    sz = Math.max(sz, Math.abs(cpj.x), Math.abs(cpj.y));
                }
                pp.dx = 2 * r;
                pp.dy = 2 * r;
                pp.dz = 2 * r;
                pp.z = -r;
                pp.up = true;
                pl.b = 2 * r;
                pl.dx = sz * 2;
                pl.dy = sz * 2;
                pl.up = true;
                set_str(round(r, 2), "@vs")
            }
        }
    }
    set_func("plot", move);
    three_paint("plot", obj);
}

export function future_value(n = 0, r = 0, pv = 0, pmt = 0, due = false) {
    let rn = Math.pow(1 + r, n);
    return pmt * (rn - 1) / r * (due ? (1 + r) : 1) + pv * rn;
}

export function present_value(n = 0, r = 0, pmt = 0, fv = 0, due = false) {
    let rn = Math.pow(1 + r, -n);
    return pmt * (1 - rn) / r * (due ? (1 + r) : 1) + fv * rn;
}

export function finance_page(v = "n", nf = "@n", rf = "@r", pvf = "@pv", pmf = "@pmt", fvf = "@fv", duf = "@due") {
    let n = get_num(nf, 0, true);
    let r = get_num(rf, 0, true);
    let pv = get_num(pvf, 0, true);
    let pmt = get_num(pmf, 0, true);
    let fv = get_num(fvf, 0, true);
    let due = get_boo(duf, false);
    if (v == "n") set_str(0, nf);
    else if (v == "r") set_str(0, rf);
    else if (v == "pv") set_str(present_value(n, r, pmt, fv, due), pvf);
    else if (v == "pmt") set_str(0, pmf);
    else if (v == "fv") set_str(future_value(n, r, pv, pmt, due), fvf);
}

export function interest_page(v = "er", nf = "@ny", nrf = "@nr", erf = "@er", eaf = "@ear") {
    let n = get_num(nf, 0, true);
    let nr = get_num(nrf, 0, true);
    let er = get_num(erf, 0, true);
    let ear = get_num(eaf, 0, true);
    if (v == "n") {
        set_str(0, nf);
        set_str(0, eaf);
    }
    else if (v == "n") {
        set_str(0, nf);
        set_str(0, eaf);
    }
    else if (v == "n") {
        set_str(0, nf);
        set_str(0, eaf);
    }
}

export function highlight_image(id = "", color = "red", thick = "5") {
    let item = get_elem(id);
    if (item.style.border == "none")
        item.style.border = thick + "px solid " + color;
    else
        item.style.border = "none";
}

export function filter_image_page() {

}

export function add_zero(text = "", len = 3, fill = " ") {
    let ln = text.length;
    let la = fill.length;
    let tx = get_str(text);
    for (let i = ln; i < len; i += la) tx = fill + tx;
    return tx;
}

export function randomize_exam_page(input = "", list = "", output = input, ans = "", label = "A,B,C,D,E", sep = ",") {
    let lines = get_str(input, "", true).split("\n");
    let starts = get_str(list, "").split(sep);
    let choices = get_str(label, "").split(sep);
    let on = 0;
    let out = "";
    let asw = "";
    let cur = [];
    let ind = [];
    console.log(choices);
    for (let ln of lines) {
        if (ln.startsWith(starts[on])) {
            cur.push(ln.substring(starts[on].length));
            on++;
        }
        else {
            if (on > 0) {
                ind = shuffle(seq(0, cur.length - 1, 1));
                for (let c = 0; c < cur.length; c++) {
                    out += starts[c] + cur[ind[c]] + "\n";
                    if (ind[c] == 0) asw += (c < choices.length ? choices[c] : "?") + sep + " ";
                }
            }
            out += ln + "\n";
            cur.length = 0;
            on = 0;
        }
    }
    set_str("\n" + out.trim(), output);
    set_str(asw.trim(), ans);
}

export function po_go_page(text = "@input", inn = "@input", out = "@output") {
    let list = [];
    let check = [];
    let ori = get_str(text).split("\n");
    let cur = "";
    let name = "";
    let index = "";
    let full = "";
    let sub = [];
    for (let ln of ori) {
        sub = ln.split(",");
        index = add_zero(sub[0], 3, "0");
        full += sub.slice(1).join("_");
        if (cur != index) {
            list.push(name + "?" + index + "_" + full);
            check.push(index);
            cur = index;
        }
        else {

        }
    }
    set_str(list.join(";;"), inn);
    set_str(check.join(";;"), out);
}

export function tee_ko_dir(s, p, i, j, di, dj) {
    let cur = 0;
    while (cur < 5) {
        let ni = i + di * (cur + 1);
        let nj = j + dj * (cur + 1);
        if (is_between([ni, nj], 0, 4) && s[ni][nj] == p) cur++;
        else break;
    }
    return cur;
}

export function tee_ko_sq(s, p, i, j, di, dj) {
    let cur = 0;
    if (is_between([i + di, j + dj], 0, 4)) {
        if (s[i + di][j + dj] == p) cur++;
        if (s[i + di][j] == p) cur++;
        if (s[i][j + dj] == p) cur++;
    }
    return cur;
}

export function tee_ko_max(s, p) {
    let max = 0;
    let cur = 0;
    for (let i = 0; i < s.length; i++) {
        for (let j = 0; j < s.length; j++) {
            if (s[i][j] == p) {
                for (let d of [[1, 0, -1, 0], [0, 1, 0, -1], [1, 1, -1, -1], [1, -1, -1, 1]]) {
                    cur = 1 + tee_ko_dir(s, p, i, j, d[0], d[1]) + tee_ko_dir(s, p, i, j, d[2], d[3]);
                    max = Math.max(max, cur);
                }
                for (let d of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                    cur = 1 + tee_ko_sq(s, p, i, j, d[0], d[1]);
                    max = Math.max(max, cur);
                }
            }

        }
    }
    console.log(p, max);
    return max;
}

export function question_list_to_code_page(original = "", program = "", limit = "", fill = "", pre = "", post = "") {
    let lines = get_str(original, "", true).split("\n");
    let text = "";
    let px = get_str(pre, "", true);
    let py = get_str(post, "", true);
    let prog = "";
    let c = [];
    let start = false;
    let sub = 1;
    let index = 1;
    let max = get_num(limit, 1);
    let parts = [];
    let rest = get_str(fill, "empty-t{CS540Q}(*q:0)", true);
    let empty = "@@" + substring_between(rest, "", "{");
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith("!!!")) {
            if (start) {
                start = false;
                sub = 1;
                c.sort();
                for (let i = 0; i < c.length; i++) {
                    if (c[i].includes("##")) {
                        parts = replace(c[i], "##", String(sub)).split(";;");
                        sub++;
                    }
                    else parts = [c[i], ""];
                    text += parts[0] + "\n";
                    if (parts[1]) prog += parts[1] + "\n";
                }
                for (let i = sub; i <= max; i++) text += "@@" + substring_between("@@" + rest, "@@", "(*q") + "(*q:" + i + ")\n";
                text += "!!!\n";
                prog += py + "\n\n";
                index++;
                c = [];
            }
            else {
                start = true;
                text += "!!!" + index + "\n";
                prog += replace(px, "00", "" + index) + "\n";
            }
        }
        else if (start) {
            if (lines[i].startsWith(empty)) sub = 1;
            else if (lines[i].startsWith("@@")) c.push("@@" + substring_between(lines[i], "@@", "(*q") + "(*q:##) ////" + substring_between(lines[i], "////") + ";;    q_" + substring_between(lines[i], "@@", ["-", "{"]) + "(gen, \"##\", id);");
            else c.push(lines[i]);
        }
    }
    set_str(text, original);
    set_str(prog, program);
}

export function plot_flappy_bird(name = "@final", param = "_0", centers = "_1") {
    let h = get_num("@h" + param, 20);
    let g = get_num("@g" + param, 20);
    let d = get_num("@d" + param, 1);
    let u = get_num("@u" + param, 10);
    let c = get_vec("@centers" + centers, []);
    let a = get_vec(name + "_a", []);
    let n = c.length;
    let top = 100;
    let p = top / 2;
    let pp = p;
    let ac = 0;
    let dd = false;
    let plot = [];
    for (let i = 1; i < n; i++) {
        plot.push({ type: "line", x0: i * h, x1: i * h, y0: 0, y1: c[i] - g / 2 });
        plot.push({ type: "line", x0: i * h, x1: i * h, y0: top, y1: c[i] + g / 2 });
        for (let j = 0; j < h; j++) {
            ac = clamp(Math.round(a[(i - 1) * h + j]), 0, 1);
            pp = p;
            p = p + ac * u - (1 - ac) * d;
            plot.push({ type: "line", x0: (i - 1) * h + j, y0: pp, x1: (i - 1) * h + j + 1, y1: p, c0: dd ? "green" : "blue" });
        }
        if (!dd && (p > c[i] + g / 2 || p < c[i] - g / 2)) {
            plot.push({ type: "line", x0: i * h, x1: i * h, y0: 0, y1: c[i] - g / 2, c0: "red" });
            plot.push({ type: "line", x0: i * h, x1: i * h, y0: top, y1: c[i] + g / 2, c0: "red" });
            dd = true;
        }
    }
    two_paint(name + "_plot", plot);
}

export function run_flappy_bird(name = "@game", net = "", param = "_0") {
    let h = get_num("@h" + param, 20);
    let g = get_num("@g" + param, 20);
    let d = get_num("@d" + param, 1);
    let u = get_num("@u" + param, 10);
    let w1 = get_mat(net + "_w1");
    let w2 = [get_vec(net + "_w2")];
    if (w2.length) w2 = transpose(w2);
    let n = 5;
    let w = 0.5;
    let top = 100;
    let c = top / 2;
    let center = [];
    let x = 0;
    let db = g / 2;
    let t = 0;
    let dt = 0.1;
    let f = 0;
    set_str(0, name + "_fit");
    set_str(c, name + "_center");
    set_str(0, name + "_f1");
    set_str(0, name + "_f2");
    set_str(0, name + "_as");
    let next_c = function (c) {
        let max = Math.floor((top - g - c - h * d) / (u - d));
        let min = Math.ceil((g - c - h * d) / (u - d));
        let jump = rand_int(Math.max(min, 0), max);
        let ex = c + jump * u - (h - jump) * d;
        let half = Math.ceil(g / 4);
        let nc = clamp(ex + rand_int(-half, half), g, top - g);
        set_str(get_str(name + "_center") + "," + nc, name + "_center");
        return nc;
    }
    for (let i = 0; i < n; i++) {
        center.push(c);
        c = next_c(c);
    }
    let obj = [];
    let fun = function (obj) {
        let fz = get_num(name + "_fit", 0);
        if (fz == 0) {
            f += dt;
            let bird = get_object_by_type(obj, "text", true);
            let flap = get_str(name + "_next");
            bird.xc = 0;
            bird.yc = clamp(bird.loc + dt * (flap == "1" ? u : -d), 0, top);
            bird.loc = bird.yc;
            bird.dx = db;
            bird.dy = db;
            let obs = get_object_by_type(obj, "rect");
            for (let i = 0; i < n; i++) {
                obs[2 * i].x0 = (i + 1) * h - w - t - f;
                obs[2 * i + 1].x0 = (i + 1) * h - w - t - f;
                obs[2 * i].x1 = (i + 1) * h + w - t - f;
                obs[2 * i + 1].x1 = (i + 1) * h + w - t - f;
                obs[2 * i].y0 = 0;
                obs[2 * i + 1].y0 = top;
                obs[2 * i].y1 = center[x + i] - 0.5 * g;
                obs[2 * i + 1].y1 = center[x + i] + 0.5 * g;
            }
            let scale = get_object_by_type(obj, "scale", true);
            if (scale) scale_bounding_box(obj, scale.bd0, scale.bd1);
            if (f > 1) {
                f = 0;
                t += 1;
                let x1 = h - t;
                let x2 = Math.round(bird.loc - center[x]);
                set_str(x1, name + "_x1");
                set_str(x2, name + "_x2");
                set_str(get_str(name + "_f1") + "," + x1, name + "_f1");
                set_str(get_str(name + "_f2") + "," + x2, name + "_f2");
                set_str(get_str(name + "_as") + "," + flap, name + "_as");
                if (w1.length && w1[0].length && w2.length) set_str(activate_nn([x1, x2], [w1, w2]) >= 0.5 ? "1" : "0", name + "_next");
                else if (net) set_str(x2 < 0 ? "1" : "0", name + "_next");
                else set_str("0", name + "_next");
                if (t == h) {
                    t = 0;
                    set_str(x, name + "_d");
                    if (Math.abs(x2) > g / 2) {
                        obs[0].c1 = "red";
                        obs[1].c1 = "red";
                        set_str(x - Math.abs(x2), name + "_fit");
                        let x1d = get_vec(name + "_f1", []);
                        let x2d = get_vec(name + "_f2", []);
                        let yd = get_vec(name + "_as", []);
                        if (x1d.length && x2d.length && yd.length) set_str(mat_to_str_line(transpose([x1d, x2d, yd])), name + "_data");
                    }
                    x++;
                    center.push(c);
                    c = next_c(c);
                }
            }
        }
    }
    set_func(field_name(name, false), fun);
    for (let i = 0; i < n; i++) {
        obj.push({ type: "rect", x0: (i + 1) * h - w, y0: 0, x1: (i + 1) * h + w, y1: center[i] - 0.5 * g, c1: "black" });
        obj.push({ type: "rect", x0: (i + 1) * h - w, y0: top, x1: (i + 1) * h + w, y1: center[i] + 0.5 * g, c1: "black" });
    }
    obj.push({ type: "text", x: 0, y: c, loc: c, txt: ":penguin:", dx: db, dy: db, c1: "red" });
    two_paint(name, obj);
}

export function search_file_line_page(file = "", id = "", out = "", count = "") {
    let text = get_str(file, "", true).split("\n");
    let names = get_str(file + "_name", "", true).split("\t");
    let search = get_str(id, "", true).trim().toLowerCase();
    let output = "";
    let first = true;
    let cur = 0;
    let total = 0;
    for (let ln of text) {
        if (ln.trim().startsWith("-----")) {
            cur++;
            first = true;
        }
        else if (ln.trim()) total++;
        if (ln.toLowerCase().includes(search)) {
            if (first) output += "----- " + names[cur] + " -----\n";
            output += ln + "\n";
        }
    }
    set_str(output, out);
    if (count) set_str(total, count);
}

export function cap_first(text) {
    let list = text.split(" ");
    let out = [];
    for (let l of list) {
        out.push(l.substring(0, 1).toUpperCase() + l.substring(1).toLowerCase());
    }
    return out.join(" ");
}

export function search_letter_page() {
    search_file_line_page("@grades", "@id", "@search", "@count");
    let text = get_str("@search");
    if (text.trim()) {
        let lines = text.split("\n");
        if (lines[1]) {
            let name = substring_between(lines[1], "\"", "\",").split(", ");
            if (name.length > 1) {
                set_str(cap_first(name[1] + " " + name[0]), "@name");
            }
            let step = lines[1].split(",");
            for (let i = step.length - 1; i >= 0; i--) {
                if (get_num(step[i], 0) > 0) {
                    set_str(round(step[i], 0), "grade");
                    break;
                }
            }
            let course = substring_between(lines[0], "COMPSCI_", "_0");
            let choice = get_choice("@course", course);
            if (choice.length) set_str(choice[0], "@course");
            let season = substring_between(lines[0], "Grades-", "_COMPSCI");
            if (season.startsWith("SU")) set_str("Summer", "@semester");
            else if (season.startsWith("FA")) set_str("Fall", "@semester");
            else if (season.startsWith("SP")) set_str("Spring", "@semester");
            if (season.substring(2, 4)) set_str("20" + season.substring(2, 4), "@year");
            console.log(name, course, season);
        }
    }
}

/**
 * Get all choices of a select
 * @param {string} field The field name
 * @param {string} check If non-empty search for the elements containing text
 * @returns {string[]}
 */
export function get_choice(field, check = "") {
    let elem = get_elem(field);
    if (elem.options) {
        let op = Array.from(elem.options).map(e => e.value);
        if (check) return op.filter(o => o.includes(check));
        else return op;
    }
    else return [];
}

/**
 * Get values from multiple fields as an object
 * @param {string[]|string} field 
 * @returns {object}
 */
export function get_obj(field) {
    let obj = {};
    if (is_vec(field)) {
        for (let f of field) obj[field_name(f, false)] = get_str(f, "", true);
    }
    else obj[field_name(field, false)] = get_str(field, "", true);
    return obj;
}

export function get_date(full = true, year = true) {
    let date = new Date();
    let months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return months[date.getMonth()] + " " + date.getDate() + (year ? ", " + date.getFullYear() : "");
}

export function gen_letter_page() {
    let obj = get_obj(["count", "name", "gender", "grade", "course", "semester", "year", "grade_too", "course_too", "semester_too", "year_too", "percent", "template"]);
    let letter = obj.template;
    if (letter == "") letter = `-@@type = letter
@@background = UW_ltr_4c.pdf
@@title_page_letter \\doublespacing \\allowdisplaybreaks \\raggedbottom

$$

%%%load_csv list.csv

To the Review Committee,

The applicant ___name___ was in the ___course___ course I taught in ___year___. ___They___ obtained a numerical course grade of ___grade___, and ___their___ academic performance is among the top ___percent___ percent of around ___count___ students I taught in the last ___age___ years. I believe ___they___ would be able to succeed at @@(school).

___first___ and I had minimal interactions during the semester, but we discussed ___their___ graduate school applications earlier this semester, and after reading ___their___ transcript and resume, I believe ___their___ academic performance and work experience demonstrate that ___they___ is well-prepared for the @@(program) program at @@(school).

Young Wu

@@fig_scale 0.2
%%%pic Signature.PNG

___date___`;
    let date = new Date();
    obj.age = String(Number(date.getFullYear()) - 2019 + 1);
    obj.date = get_date();
    letter = replace(letter, "___name___", obj.name);
    letter = replace(letter, "___first___", substring_between(obj.name, "", " "));
    letter = replace(letter, "___age___", obj.age);
    letter = replace(letter, "___count___", String(Math.floor(obj.count / 100) * 100));
    letter = replace(letter, "___percent___", obj.percent);
    letter = replace(letter, "___date___", obj.date);
    if (obj.gender == "he") {
        letter = replace(letter, "___they___", "he");
        letter = replace(letter, "___They___", "He");
        letter = replace(letter, "___their___", "his");
        letter = replace(letter, "___Their___", "His");
        letter = replace(letter, "___them___", "him");
        letter = replace(letter, "___Them___", "Him");
    }
    else if (obj.gender == "she") {
        letter = replace(letter, "___they___", "she");
        letter = replace(letter, "___They___", "She");
        letter = replace(letter, "___their___", "her");
        letter = replace(letter, "___Their___", "Her");
        letter = replace(letter, "___them___", "her");
        letter = replace(letter, "___Them___", "Her");
    }
    else if (obj.gender == "they") {
        letter = replace(letter, "___they___", "they");
        letter = replace(letter, "___They___", "They");
        letter = replace(letter, "___their___", "their");
        letter = replace(letter, "___Their___", "Their");
        letter = replace(letter, "___them___", "them");
        letter = replace(letter, "___Them___", "Them");
    }
    if (obj.grade_too) {
        letter = replace(letter, "___course___", obj.course + " and " + obj.course_too);
        letter = replace(letter, "___year___", obj.semester + " " + obj.year + " and " + obj.semester_too + " " + obj.year_too);
        letter = replace(letter, "___grade___", obj.grade + " and " + obj.grade_too);
    }
    else {
        letter = replace(letter, "___course___", obj.course);
        letter = replace(letter, "___year___", obj.semester + " " + obj.year);
        letter = replace(letter, "___grade___", obj.grade);
    }
    set_str(letter, "letter");
}

export function load_competition(files = "@file_0") {
    let fs = get_str(files, "", true).split("----- ----- ----- -----");
    let ids = rep("no_name", fs.length);
    let ics = rep("car", fs.length);
    let w1 = rep([], fs.length);
    let w2 = rep([], fs.length);
    for (let i = 0; i < fs.length; i++) {
        for (let t of fs[i].split("**")) {
            if (t.trim().startsWith("name")) ids[i] = substring_between(t, ":", "").trim();
            else if (t.trim().startsWith("icon")) ics[i] = substring_between(t, ":", "").trim();
            else if (t.trim().startsWith("weight")) w1[i] = get_weights(substring_between(t, ":", ""));
            else if (t.trim().startsWith("second")) w2[i] = get_weights(substring_between(t, ":", ""));
        }
    }
    return [ids, ics, w1, w2];
}

/**
 * Convert a normal vector to axis-angle representation
 * @param {number[]} x Normal vector
 * @param {number[]} o Original axis (default [0, 0, 1])
 * @returns {number[]} Axis and angle
 */
export function normal_to_axis_angle(x, o = [0, 0, 1]) {
    let ux = unit_vec(x);
    let uo = unit_vec(o);
    let cs = cross(ux, uo);
    let axis = unit_vec(cs);
    let angle = Math.atan2(norm(cs), dot(ux, uo));
    return [...axis, angle];
}

/**
 * Convert wall parameters to translation, rotation, and scale
 * @param {number} x Start x coordinate
 * @param {number} y Start y coordinate
 * @param {number[]} o Original axis (default [0, 0, 1])
 * @param {number[]} t Thickness vector (default [0, 0.1, 0])
 * @returns {number[]} Translation, rotation, and scale parameters
 */
export function wall_to_trs(x, y, o = [0, 0, 1], t = [0, 0.1, 0]) {
    let d = vec_add(x, y, 1, -1);
    let m = vec_add(x, y, 0.5, 0.5);
    let n = normal_to_axis_angle(d, o);
    return [...m, ...n, norm(t), norm(o), norm(d)];
}

export function run_race_three(canvas = "@env") {
    let obj = [];
    let n = 100;
    let walls = rand(-1, 1, n, 4);
    let b = 0;
    let h = 0.1;
    let r = 0.01;
    let trs = walls.map(w => wall_to_trs([w[0], w[1], b], [w[2], w[3], b], [0, 0, h], [0, r, 0]));
    obj.push({ type: "sphere", x: 0, y: 0, z: 0, r: 0.01, color: "black" });
    obj.push({ type: "batch", pts: trs, sp: "box", color: "red" });
    three_paint(canvas, obj);
    console.log("HERE");
}

export function run_race(canvas = "@canvas", num = "1", control = "1", out = "@out", track = "@track", time = "0") {
    let limit = get_num(time, 0);
    let comp = limit > 0;
    let text = get_emoji("car");
    let list = Object.keys(get_global("def", "emoji"));
    let po = comp ? [] : [get_str(control + "_icon", "car") || "car"];
    let no = comp ? [] : ["no_name"];
    let utf = get_boo(control + "_tf", false);
    let pure = get_boo(track + "_pure", false, false);
    let obj = [];
    let car = [];
    let edge = [];
    let dir = [];
    let rays = [];
    let ray = [];
    let icon = [];
    let other = get_num(num, 0);
    let net = [];
    let q = [];
    let ctrl = get_num(control, 0);
    if (ctrl > 0) q = [ctrl];
    else if (ctrl < 0) q = [-ctrl];
    else if (!comp) {
        net.push(get_weights(control, [rand(-1, 1, 9, 18), rand(-1, 1, 18, 6), rand(-1, 1, 6, 4)], false, true));
        let qc = 0;
        if (pure) qc = net[0][0].length - 1;
        else if (net[0].length > 4) qc = net[0][0].length - 5;
        else qc = 5;
        q.push(Math.max(qc, 1));
    }
    let n = 1;
    if (other < 0) n = -other + 1;
    else if (other > 0) n = other + 1;
    else {
        if (comp) {
            let submit = load_competition(num);
            for (let i = 0; i < submit[0].length; i++) {
                if (submit[2][i].length && submit[2][i][0].length > 1 && submit[2][i][0].length < 35) {
                    no.push(submit[0][i]);
                    po.push(submit[1][i]);
                    net.push(submit[2][i]);
                    let qc = 0;
                    if (pure) qc = submit[2][i][0].length - 1;
                    else if (submit[2][i][0].length > 4) qc = submit[2][i][0].length - 5;
                    else qc = 1;
                    q.push(Math.max(qc, 1));
                }
                if (submit[3][i].length && submit[3][i][0].length > 1 && submit[3][i][0].length < 35) {
                    no.push(submit[0][i]);
                    po.push(submit[1][i]);
                    net.push(submit[3][i]);
                    let qc = 0;
                    if (pure) qc = submit[3][i][0].length - 1;
                    else if (submit[3][i][0].length > 4) qc = submit[3][i][0].length - 5;
                    else qc = 1;
                    q.push(Math.max(qc, 1));
                }
            }
            n = no.length;
        }
        else {
            let submit = get_str(num, "", true).split("=====");
            for (let i = 0; i < submit.length; i++) {
                let nii = get_weights(submit[i], [], false);
                if (nii.length) {
                    net.push(nii);
                    let qc = 0;
                    if (pure) qc = nii[0].length - 1;
                    else if (nii[0].length > 4) qc = nii[0].length - 5;
                    else qc = 1;
                    q.push(Math.max(qc, 1));
                }
            }
            n = submit.length + 1;
        }
    }
    let tf_net = [];
    if (utf) tf_net = net.map(nt => load_tf(nt, ["ReLU", "ReLU", "Softmax"]));
    let lnf = get_str(track, "");
    let lines = rand(-1, 1, 5, 4);
    if (!lnf) create_track_page(comp ? "9" : "10", "0.2", track, "-1", "1");
    lines = get_set_mat(track, rand(-1, 1, 5, 4));
    let m = lines.length;
    let rc = 0.03;
    let acc = 0.025;
    let dcc = 0.125;
    let tcc = 1 - 0.0125;
    let min = 0.0001;
    let max = 0.01;
    let da = 0.01;
    let rest = 500;
    let vsc = 0.01;
    let bd = 1;
    let dv;
    let half = get_boo(track + "_half", false, true);
    let rect = { type: "rect", x0: -bd, y0: -bd, x1: bd, y1: bd };
    let rec = { type: "icon", pts: [[0, -1.125]], dx: rc * 4, txt: ":camera:" };
    let timer = { type: "icon", pts: [[0.5, -1.125]], dx: rc * 3, txt: " " };
    let board = { type: "text", x: (n > 9 || half) ? -1.125 : 0, y: 0, dx: rc, txt: " " };
    let bts = [];
    let act = ["left", "right", "up", "down"];
    for (let i = 0; i < 4; i++) bts.push({ type: "icon", pts: [[-0.25 + i * 0.25, 1.125]], dx: rc * 4, txt: ":" + act[i] + ":" });
    let xc, yc;
    let nt = [clamp(get_num(out + "_limit", 1000, false, true), 0, 1000), clamp(get_num(out + "_frame", 1, false, true), 1, 1000), 1];
    let frame = nt[1];
    let dat = [];
    // left, right, up, down, mouse_in, record
    let ca = [];
    let na = [0, 0];
    let sc = 0;
    let score = rep(0, n);
    set_str("", out);
    for (let i = 0; i < n; i++) {
        if (i == 0) ca.push([false, false, false, true, false, get_boo(out + "_check", false, true)]);
        else ca.push([false, false, false, true, false, false]);
        xc = 0.5 * (lines[(2 * i) % m][0] + lines[(2 * i + 1) % m][0]);
        yc = 0.5 * (lines[(2 * i) % m][1] + lines[(2 * i + 1) % m][1]);
        let xnc = 0.5 * (lines[(2 * i + 2) % m][0] + lines[(2 * i + 3) % m][0]);
        let ync = 0.5 * (lines[(2 * i + 2) % m][1] + lines[(2 * i + 3) % m][1]);
        let qi = i < q.length ? q[i] : q[0];
        let dq = Math.PI / (qi - 1);
        na = unit_vec([xnc - xc, ync - yc], (max + min) / 2);
        car.push({ type: "cir", x: xc, y: yc, xc: xc, yc: yc, r: rc, dx: rc * 2, dy: rc * 2, vx: na[0], vy: na[1], ct: 0, ray: rep(0, qi) });
        icon.push({ type: "text", x: xc, y: yc, txt: ":" + (po.length > i ? po[i] : rand_elem(list)) + ":", dx: rc * 2, dy: rc * 2, xc: xc, yc: yc });
        dv = [car[i].vx * vsc, car[i].vy * vsc];
        dir.push({ type: "line", x0: car[i].x, y0: car[i].y, x1: car[i].x + dv[0], y1: car[i].y + dv[1], arrow: "->", color: "blue" });
        dv = rotate_angle(dv, qi > 1 ? -Math.PI / 2 : 0);
        ray = [];
        for (let j = 0; j < qi; j++) {
            ray.push({ type: "line", x0: car[i].x, y0: car[i].y, x1: car[i].x + dv[0], y1: car[i].y + dv[1], color: ((i == 0 && (!comp)) ? "rgba(255, 0, 0, 1)" : "rgba(255, 0, 0, 0.1)") });
            dv = rotate_angle(dv, dq);
        }
        rays.push(ray);
    }
    for (let i = 0; i < m; i++) {
        if (!half || i % 2) edge.push({ type: "line", x0: lines[i][0], y0: lines[i][1], x1: lines[i][2], y1: lines[i][3], color: "green" });
    }
    obj.push(rect, rec, timer, board, ...edge, ...car, ...dir, ...icon);
    if (!net.length || !net[0].length) obj.push(...bts);
    for (let i = 0; i < n; i++) obj.push(...rays[i]);
    let move = function () {
        if (comp && limit >= 0) {
            limit--;
            timer.txt = "" + limit;
        }
        if (!comp || limit >= 0) {
            vsc = 10;
            sc = rect.x1 - rect.x0;
            let c;
            let cp;
            let cv;
            let dc;
            let pt;
            let rv;
            let md;
            let mp;
            let cur;
            for (let i = 0; i < n; i++) {
                c = car[i];
                let px = c.xc;
                let py = c.yc;
                if (c.ct == 0) {
                    c.xc += c.vx;
                    c.yc += c.vy;
                }
                // Walls
                if (c.xc + 0.5 * c.dx >= rect.x1 || c.xc - 0.5 * c.dx <= rect.x0) {
                    c.xc = clamp(c.xc, rect.x0 + 0.5 * c.dx, rect.x1 - 0.5 * c.dx);
                    if (c.ct == 0) {
                        c.vx *= -dcc;
                        c.ct = rest;
                    }
                }
                if (c.yc + 0.5 * c.dy >= rect.y1 || c.yc - 0.5 * c.dy <= rect.y0) {
                    c.yc = clamp(c.yc, rect.y0 + 0.5 * c.dy, rect.y1 - 0.5 * c.dy);
                    if (c.ct == 0) {
                        c.vy *= -dcc;
                        c.ct = rest;
                    }
                }
                // Other cars
                if (!comp || half) {
                    cv = norm([c.vx, c.vy]);
                    for (let j = 0; j < n; j++) {
                        cp = car[j];
                        dc = dist([c.xc, c.yc], [cp.xc, cp.yc]);
                        if (i != j && dc <= c.dx) {
                            if (c.ct == 0) {
                                c.vx = (c.xc - cp.xc) / dc * dcc;
                                c.vy = (c.yc - cp.yc) / dc * dcc;
                                c.ct = rest;
                            }
                            c.xc += (c.xc - cp.xc) / dc * (c.dx - dc) / 2;
                            c.yc += (c.yc - cp.yc) / dc * (c.dy - dc) / 2;
                        }
                    }
                }
                // Obstacles
                for (let j = 0; j < edge.length; j++) {
                    cp = edge[j];
                    pt = closest_point_on_line([c.xc, c.yc], [cp.x0, cp.y0], [cp.x1, cp.y1], true);
                    dc = dist([c.xc, c.yc], pt);
                    if (dc < c.dx / 2) {
                        if (c.ct == 0) {
                            rv = reflect([c.vx, c.vy], [c.xc - pt[0], c.yc - pt[1]]);
                            c.vx = rv[0] * dcc;
                            c.vy = rv[1] * dcc;
                            c.ct = rest;
                        }
                        c.xc += (c.xc - pt[0]) / dc * (c.dx - dc * 2) / 2;
                        c.yc += (c.yc - pt[1]) / dc * (c.dy - dc * 2) / 2;
                    }
                }
                // Control
                if (i < ca.length && c.ct == 0) {
                    if (ca[i][0]) {
                        na = rotate_angle([c.vx, c.vy], da, [0, 0]);
                        c.vx = na[0] * tcc;
                        c.vy = na[1] * tcc;
                        cur = 0;
                    }
                    else if (ca[i][1]) {
                        na = rotate_angle([c.vx, c.vy], -da, [0, 0]);
                        c.vx = na[0] * tcc;
                        c.vy = na[1] * tcc;
                        cur = 1;
                    }
                    else if (ca[i][2]) {
                        c.vx *= 1 + acc;
                        c.vy *= 1 + acc;
                        cur = 2;
                    }
                    else cur = 3;
                }
                else if (c.ct == 0) {
                    c.vx *= 1 + 0.5 * acc;
                    c.vy *= 1 + 0.5 * acc;
                }
                // Acceleration
                if (norm([c.vx, c.vy]) < min * sc) {
                    na = unit_vec([c.vx, c.vy], min * sc);
                    c.vx = na[0];
                    c.vy = na[1];
                }
                else if (norm([c.vx, c.vy]) > max * sc) {
                    na = unit_vec([c.vx, c.vy], max * sc);
                    c.vx = na[0];
                    c.vy = na[1];
                }
                // Update states
                let qi = i < q.length ? q[i] : q[0];
                let dq = Math.PI / (qi - 1);
                dv = rotate_angle([c.vx, c.vy], qi > 1 ? -Math.PI / 2 : 0);
                mp = [c.xc, c.yc];
                for (let j = 0; j < qi; j++) {
                    md = Math.abs(rect.x1 - rect.x0) + Math.abs(rect.y1 - rect.y0);
                    let list = [[[rect.x0, rect.y0], [rect.x0, rect.y1]], [[rect.x1, rect.y0], [rect.x1, rect.y1]], [[rect.x0, rect.y0], [rect.x1, rect.y0]], [[rect.x0, rect.y1], [rect.x1, rect.y1]]];
                    for (let k = 0; k < edge.length; k++) list.push([[edge[k].x0, edge[k].y0], [edge[k].x1, edge[k].y1]]);
                    if (!comp || half) {
                        for (let k = 0; k < n; k++) {
                            if (k != i) list.push([[car[k].xc, car[k].yc], [car[k].dx / 2]])
                        }
                    }
                    for (let e of list) {
                        if (e[1].length == 1) pt = ray_intersect_circle([c.xc, c.yc], dv, e[0], e[1][0]);
                        else pt = ray_intersect_seg([c.xc, c.yc], dv, e[0], e[1]);
                        if (pt.length) {
                            dc = dist([c.xc, c.yc], pt);
                            if (dc < md) {
                                md = dc;
                                mp = pt;
                            }
                        }
                    }
                    rays[i][j].x0 = c.xc;
                    rays[i][j].y0 = c.yc;
                    rays[i][j].x1 = mp[0];
                    rays[i][j].y1 = mp[1];
                    c.ray[j] = dist([c.xc, c.yc], mp);
                    // rays[i][j].x1 = c.xc + dv[0];
                    // rays[i][j].y1 = c.yc + dv[1];
                    dv = rotate_angle(dv, dq);
                }
                // Update velocity
                dir[i].x0 = c.xc;
                dir[i].y0 = c.yc;
                dir[i].x1 = c.xc + c.vx * vsc;
                dir[i].y1 = c.yc + c.vy * vsc;
                c.ct = Math.max(c.ct - 1, 0);
                icon[i].xc = c.xc;
                icon[i].yc = c.yc;
                // Compute data
                let feature = [];
                let full = [...scale_to([car[i].xc, car[i].yc], rect.x0, rect.x1, 0, 1), ...scale_length_to([car[i].vx, car[i].vy], rect.x0, rect.x1, 0, 1), ...scale_length_to(car[i].ray, rect.x0, rect.x1, 0, 1)];
                if (!pure) feature.push(full[0], full[1], full[2], full[3]);
                feature.push(full.slice(4));
                if (net.length > i && net[i].length) {
                    let nxa = utf ? classify_tf(feature, tf_net[i]) : classify_nn(feature, net[i], [re_lu, re_lu, soft_max]);
                    for (let j = 0; j < 3; j++) ca[i][j] = false;
                    ca[i][nxa] = true;
                }
                // Store data
                if (i == 0) {
                    if (ca[0][5] && nt[0] > 0 || nt[3] == 1) {
                        nt[1]--;
                        if (nt[1] <= 0) {
                            nt[0]--;
                            nt[1] = frame;
                            dat.push([cur, ...full]);
                            set_str(nt[0], out + "_limit");
                            timer.txt = "" + nt[0];
                            if (nt[3] == 1) {
                                nt[3] = 0;
                                set_str(mat_to_str_line(dat, 4), out);
                                ca[0][5] = false;
                                set_boo(out + "_check", false);
                            }
                            if (nt[0] == 1) nt[3] = 1;
                        }
                    }
                    else {
                        ca[0][5] = get_boo(out + "_check", false, true);
                        nt[0] = clamp(get_num(out + "_limit", 1000, false, true), 0, 1000);
                        nt[1] = clamp(get_num(out + "_frame", 1, false, true), 1, 1000);
                    }
                }
                // Compute score
                score[i] += dist([px, py], [c.xc, c.yc]);
            }
            if (comp) {
                let stx = "\n";
                let ftx = "\n";
                let args = arg_sort(score, false);
                for (let i = 0; i < n; i++) {
                    stx += Math.round(score[args[i]]) + get_emoji(po[args[i]]) + "\n";
                    ftx += Math.round(score[args[i]]) + " ... [" + q[args[i]] + "] ... " + get_emoji(po[args[i]]) + " ... \"" + no[args[i]] + "\" ... " + "\n";
                }
                set_str(ftx.replaceAll("\n", get_br()), out);
                if (n > 9 || half) board.txt = stx;
                else board.txt = ftx;
            }
        }
    }
    let cvs = get_elem(canvas);
    if (!net.length || !net[0].length) {
        window.onkeydown = function (e) {
            if (ca[0][4] || ca[0][5]) {
                e.preventDefault();
                if (e.key == "ArrowLeft" || e.key.toLowerCase() == "a") ca[0][0] = true;
                else if (e.key == "ArrowRight" || e.key.toLowerCase() == "d") ca[0][1] = true;
                else if (e.key == "ArrowUp" || e.key.toLowerCase() == "w") ca[0][2] = true;
                else if (e.key == "ArrowDown" || e.key.toLowerCase() == "s") ca[0][3] = true;
            }
        }
        window.onkeyup = function (e) {
            if (ca[0][4] || ca[0][5]) {
                e.preventDefault();
                if (e.key == "ArrowLeft" || e.key.toLowerCase() == "a") ca[0][0] = false;
                else if (e.key == "ArrowRight" || e.key.toLowerCase() == "d") ca[0][1] = false;
                else if (e.key == "ArrowUp" || e.key.toLowerCase() == "w") ca[0][2] = false;
            }
        };
        cvs.onmouseenter = function (e) {
            ca[0][4] = true;
        }
        cvs.onmouseleave = function (e) {
            ca[0][4] = false;
        }
    }
    cvs.onmousedown = function (e) {
        let pt = get_mouse(cvs, e);
        if (dist([pt.x, pt.y], [rec.xc, rec.yc]) < rec.dx) set_boo(out + "_check", !get_boo(out + "_check", true));
        for (let i = 0; i < 4; i++) {
            if (dist([pt.x, pt.y], [bts[i].xc, bts[i].yc]) < bts[i].dx) {
                ca[0][i] = true;
            }
        }
    }
    cvs.onmouseup = function (e) {
        let pt = get_mouse(cvs, e);
        for (let i = 0; i < 3; i++) {
            if (dist([pt.x, pt.y], [bts[i].xc, bts[i].yc]) < bts[i].dx) {
                ca[0][i] = false;
            }
        }
    }
    set_func(field_name(canvas, false), move);
    two_paint(canvas, obj);
}

export function count_connect(state, i, j, di = 0, dj = 0) {
    if (di == 0 && dj == 0) return Math.max(count_connect(state, i, j, 1, 0), count_connect(state, i, j, 0, 1), count_connect(state, i, j, 1, 1), count_connect(state, i, j, -1, 1));
    else {
        let c = 0;
        let ci = i;
        let cj = j;
        while (is_between(ci, 0, state.length - 1) && is_between(cj, 0, state[0].length - 1) && state[ci][cj] == state[i][j]) {
            c++;
            ci += di;
            cj += dj;
        }
        ci = i - di;
        cj = j - dj;
        while (is_between(ci, 0, state.length - 1) && is_between(cj, 0, state[0].length - 1) && state[ci][cj] == state[i][j]) {
            c++;
            ci -= di;
            cj -= dj;
        }
        return c;
    }
}

export function connect_four_player(state) {
    let cur = 0;
    let rem = 0;
    let nr = state.length;
    let nc = state[0].length;
    for (let i = 0; i < nr; i++) {
        for (let j = 0; j < nc; j++) {
            if (state[i][j] == 1) cur++;
            else if (state[i][j] == -1) cur--;
            else rem++;
        }
    }
    return rem == 0 ? 0 : cur > 0 ? -1 : 1;
}

export function connect_four_sbe(state) {
    let cp = 0;
    let cn = 0;
    let nr = state.length;
    let nc = state[0].length;
    for (let i = 0; i < nr; i++) {
        for (let j = 0; j < nc; j++) {
            if (state[i][j] == 1) cp = Math.max(cp, count_connect(state, i, j));
            else if (state[i][j] == -1) cn = Math.max(cn, count_connect(state, i, j));
        }
    }
    if (cp >= 4) return 1;
    else if (cn >= 4) return -1;
    else return (cp - cn) / 4;
}

export function connect_four_trans(state, player = -1, action = 0) {
    if (Math.abs(connect_four_sbe(state)) == 1) return [];
    let ns = clone(state);
    let ps = -1;
    for (let i = 0; i < state.length; i++) {
        if (state[i][action] == 0) ps = i;
        else break;
    }
    if (ps >= 0) {
        ns[ps][action] = player;
        return ns;
    }
    else return [];
}

export function connect_four_value(state, player = -1, limit = 5) {
    let sbe = connect_four_sbe(state);
    if (limit == 0 || Math.abs(sbe) == 1) return sbe;
    else {
        let mx = -player;
        let move = false;
        for (let i = 0; i < state[0].length; i++) {
            let ns = connect_four_trans(state, player, i);
            if (ns.length) {
                let vs = connect_four_value(ns, -player, limit - 1);
                if (player == 1) mx = Math.max(mx, vs);
                else mx = Math.min(mx, vs);
                move = true;
            }
        }
        return move ? mx : 0;
    }
}

export function connect_four_br(state, player = -1, limit = 5) {
    let mx = -player * 2;
    let ax = [];
    for (let i = 0; i < state[0].length; i++) {
        let ns = connect_four_trans(state, player, i);
        if (ns.length) {
            let vs = connect_four_value(ns, -player, limit - 1);
            if (mx == vs) ax.push(i);
            else if ((player == 1 && mx < vs) || (player == -1 && mx > vs)) {
                mx = vs;
                ax = [i];
            }
        }
    }
    return ax;
}

export function connect_four_page(plot = "@plot", network = "", net_too = "", play = "1", start = "") {
    let obj = [];
    let nr = 6;
    let nc = 7;
    let player = get_str(play, "Red", true) == "Red" ? 1 : -1;
    let net_0 = get_weights(network, [], false, true);
    let comp = get_str(net_too, "").length > 100;
    let nets = [];
    let vs = [];
    let nn = 1;
    let ns = [];
    if (comp) {
        ns = load_competition(net_too);
        for (let i = 0; i < ns[0].length; i++) {
            if (ns[2][i].length == 3) {
                nets.push(ns[2][i]);
                if (ns[3][i].length == 3) nets.push(ns[3][i]);
                else nets.push(ns[2][i]);
            }
            else {
                nets.push([rep(0, 43, 18), rep(0, 19, 6), rep(0, 7, 7)]);
                nets.push([rep(0, 43, 18), rep(0, 19, 6), rep(0, 7, 7)]);
            }
        }
        nn = nets.length / 2;
        vs = rep("", nn, nn);
        for (let i = 0; i < nn; i++) {
            for (let j = 0; j < nn; j++) vs[j][i] = get_emoji(ns[1][j]) + get_emoji(ns[1][i]);
        }
        set_str(get_br() + mat_to_str(vs, 0, get_br(), " | ", "", "", "", ""), plot + "_win");
    }
    let board = rep(0, nr, nc);
    if (player == -1) {
        let ip = -1;
        if (net_0.length > 1) ip = classify_nn(rep(0, nr * nc), net_0, [re_lu, re_lu, soft_max]);
        else ip = rand_int(0, nc - 1);
        board[nr - 1][clamp(ip, 0, nc - 1)] = 1;
    }
    let init = get_vec(start, board, false, true);
    let place = function (grid, col, obj, player = 1) {
        let ps = -1;
        let state = grid.state;
        for (let i = 0; i < nr; i++) {
            if (state[i][col] == 0) ps = i;
            else break;
        }
        if (ps >= 0) {
            state[ps][col] = player;
            let pos = pos_cell(grid, [ps, col]);
            obj.push({ type: "circle", color: player == 1 ? "red" : "blue", x: pos.x, y: pos.y, r: 0.25 * Math.min(pos.dx, pos.dy) });
            return true;
        }
        else return false;
    }
    let message = function (state, text) {
        let player = connect_four_player(state);
        let sbe = connect_four_sbe(state);
        if (player == 0) text.txt = "Game ends in a tie";
        else if (sbe == 1) text.txt = "Red wins";
        else if (sbe == -1) text.txt = "Blue wins";
        else text.txt = "SBE: " + sbe;
    }
    let state = init.length == nr * nc ? reshape(init, nr, nc) : board;
    obj.push({ type: "rect", color: "white", x0: 0, y0: 0, x1: nr * 2, y1: nr });
    let grid = { type: "grid", state: rep(0, nr, nc), mat: rep(0, nr, nc), x0: 0, y0: 0, x1: nc, y1: nr };
    let tx = { type: "text", txt: "SBE: 0", x: (nr * 2 + nc) / 2, y: nr / 2 };
    obj.push(grid, tx);
    for (let i = 0; i < nc; i++) {
        for (let j = 0; j < nr; j++) {
            if (state[nr - j - 1][i]) place(grid, i, obj, state[nr - j - 1][i]);
        }
    }
    let click = function (o = [], pt = []) {
        let tx = get_object_by_type(o, "text", true);
        if (nets.length > 1) {
            if (tx && tx.txt) {
                if (tx.txt.includes("wins") || tx.txt.includes("tie")) {
                    grid.state = rep(0, nr, nc);
                    remove_object_by_type(o, "circle");
                    tx.txt = "SBE: 0";
                }
            }
            let mxx = get_num(plot + "_step", 42);
            let red = clamp(get_num(plot + "_r", 0), 0, nn - 1);
            let blue = clamp(get_num(plot + "_b", 0), 0, nn - 1);
            let re = get_emoji(ns[1][red]);
            let be = get_emoji(ns[1][blue]);
            set_str(re + " " + ns[0][red], plot + "_1");
            set_str(be + " " + ns[0][blue], plot + "_2");
            if (mxx < 1) mxx = 42;
            let sbe = connect_four_sbe(grid.state);
            let nt = 0;
            let pl = connect_four_player(grid.state);
            while (Math.abs(sbe) < 1 && pl != 0 && nt < mxx) {
                let br = classify_nn(flatten(mat_mul(grid.state, pl)), nets[pl > 0 ? red * 2 : blue * 2 + 1], [re_lu, re_lu, soft_max]);
                let done = false;
                let nr = 0;
                while (!done && nr < 10) {
                    done = place(grid, nr > 1 ? rand_int(0, 6) : br, o, pl);
                    nr++;
                }
                pl = connect_four_player(grid.state);
                sbe = connect_four_sbe(grid.state);
                nt++;
            }
            if (Math.abs(sbe) == 1 || pl == 0) {
                if (sbe == 1) vs[red][blue] = "*" + re + be;
                else if (sbe == -1) vs[red][blue] = re + be + "*";
                else vs[red][blue] = "-" + re + be + "-";
                set_str(get_br() + mat_to_str(vs, 0, get_br(), " | ", "", "", "", ""), plot + "_win");
                if (blue + 1 >= nn) {
                    set_str((red + 1) % nn, plot + "_r");
                    set_str(0, plot + "_b");
                }
                else set_str(blue + 1, plot + "_b");
                let score = rep(0, nn);
                for (let i = 0; i < nn; i++) {
                    for (let j = 0; j < nn; j++) {
                        if (vs[i][j].startsWith("*")) score[i] += 1;
                        else if (vs[i][j].endsWith("*")) score[j] += 1;
                        else if (vs[i][j].startsWith("-")) {
                            score[i] += 0.5;
                            score[j] += 0.5;
                        }
                    }
                }
                let stx = get_br();
                let arg = arg_sort(score, false);
                for (let i = 0; i < nn; i++) stx += score[arg[i]] + " ... " + get_emoji(ns[1][arg[i]]) + " ... " + ns[0][arg[i]] + " ... " + get_br();
                set_str(stx, "leader");
            }
            if (tx && tx.txt) message(grid.state, tx);
        }
        else {
            if (tx && tx.txt && !tx.txt.includes("wins")) {
                let g = find_grid(o, pt[0]);
                if (g) {
                    let ij = find_cell(g, pt[0]);
                    let pl = place(g, ij[1], o, player);
                    if (pl) {
                        let sbe = connect_four_sbe(g.state);
                        if (Math.abs(sbe) < 1) {
                            let br = [];
                            let done = false;
                            let trial = 0;
                            while (!done && trial < 10) {
                                if (net_0.length > 1) br = trial > 0 ? [rand_int(0, 6)] : [classify_nn(flatten(mat_mul(g.state, -player)), net_0, [re_lu, re_lu, soft_max])];
                                else br = connect_four_br(g.state, -player);
                                if (br.length) done = place(g, rand_elem(br), o, -player);
                                else done = place(g, rand_int(0, 6), o, -player);
                                trial++;
                            }
                        }
                        message(g.state, tx);
                    }
                }
            }
        }
    }
    set_state("custom", plot);
    set_func(field_name(plot, false) + "_mouse", click);
    two_paint(plot, obj);
}

export function create_shape(canvas = "@plot", shape = "@shape") {
    let s = get_str(shape, "Sphere");
    let n = (s == "Cube" ? 6 : (s == "Tetrahedron" ? 4 : 0));
    let obj = get_canvas_objects(canvas);
    if (!obj || !obj.length) {
        obj = [];
        for (let i of [0, 4, 6]) obj.push({ type: "regular", n: i, color: "darkgrey", x: 0, y: 0, z: 0, r: 1, shiny: 1 });
        three_paint(canvas, obj);
        let orbit = get_global("orbit", field_name(canvas, false));
        if (orbit) {
            orbit.enableZoom = false;
            orbit.enablePan = false;
        }
    }
    for (let o of obj) {
        if (o.n == n) o.obj.visible = true;
        else o.obj.visible = false;
    }
}

export function create_shape_page(canvas = "@plot", shape = "@shape") {
    create_shape(canvas, shape);
}

export function take_picture(canvas = "@plot", image = "@image", noise = 0, rep = 1, mid_fun, end_fun) {
    let name = field_name(canvas, false);
    let camera = get_global("camera", name);
    let orbit = get_global("orbit", name);
    let dist = camera ? camera.position.length() : 1;
    let cvs = get_canvas(canvas, 3);
    let img = get_canvas(image, 1);
    let pixels = [];
    let pixel = [];
    let n = clamp(rep, 1, rep);
    let pos = [];
    let update = function () {
        if (pixel.length && camera && orbit) {
            pos = rand(-1, 1, 3);
            camera.position.set(...pos).normalize().multiplyScalar(dist);
            orbit.update();
        }
        img[1].drawImage(cvs[0], 0, 0, cvs[0].width, cvs[0].height, 0, 0, img[0].width, img[0].height);
        pixel = flatten(get_pixel(...img, 1));
        let ni = get_i(noise, pixels.length, 0, true);
        if (ni > 0) {
            for (let j = 0; j < pixel.length; j++) {
                if (rand() < ni) pixel[j] = rand_int(0, 255);
            }
        }
        pixels.push(pixel);
        if (mid_fun) mid_fun(n - pixels.length + 1);
        if (pixels.length < n) window.requestAnimationFrame(update);
        else if (end_fun) {
            end_fun(pixels);
            return pixels;
        }
    }
    update();
}

export function take_picture_page(canvas = "@plot", image = "@image", pixel = "@pixel", noise = "@noise", rep = "1", add = "false") {
    let n = clamp(get_num(rep, 1), 1, 1000);
    let sig = clamp(get_vec(noise, [0], false), 0, 100).map(x => x / 100);
    let mid = function (n) {
        set_str(n, rep);
    }
    let end = function (pixels) {
        let txt = "";
        if (get_boo(add, true)) txt = get_str(pixel, "", true);
        set_str((txt ? txt + "\n" : "") + mat_to_str_line(pixels), pixel);
    }
    take_picture(canvas, image, sig, n, mid, end);
}

export function load_classify_image_page() {
    let images = "@images_0";
    let nets = "@file_0";
    let ig = get_mat(images, rep(0, 3, 1024), false, true);
    let ns = get_str(nets, "").split("----- ----- ----- -----");
    let ids = rep("no_name", ns.length);
    let w = rep([], ns.length);
    for (let i = 0; i < ns.length; i++) {
        for (let t of ns[i].split("**")) {
            if (t.trim().startsWith("name")) ids[i] = substring_between(t, ":", "").trim();
            else if (t.trim().startsWith("weight")) w[i] = get_weights(substring_between(t, ":", ""));
        }
    }
    set_global("cp1", "test", ig);
    set_global("cp1", "ids", ids);
    set_global("cp1", "weight", w);
    set_global("cp1", "score", rep(0, ids.length));
    set_str(Math.floor(ig.length / 3), "@total_0");
    set_str(get_br() + ids.join(get_br()) + get_br(), "@leader_0");
}

export function batch_classify_image_page() {
    let images = "@images_0";
    let cvs = "@test1_0,@test2_0,@test3_0".split(",");
    let item = "@item_0";
    let out = "@total_0";
    let teams = "@team_0";
    let lds = "@leader_0";
    let cur = get_num(item, -1);
    let ig = get_global("cp1", "test");
    let ids = get_global("cp1", "ids");
    let w = get_global("cp1", "weight");
    let score = get_global("cp1", "score");
    if (!ig || !ig.length || !w || !w.length) load_classify_image_page();
    let tot = Math.floor(ig.length / 3);
    let team = get_num(teams, 0);
    let msg = rep("", ids.length);
    for (let i = 0; i < cvs.length; i++) {
        let id = cvs.length * (cur + 1) + i;
        if (id < ig.length) {
            let mx = Math.max(...ig[id]);
            if (mx <= 1.5) ig[id] = ig[id].map(x => x * 255);
            put_pixel(...get_canvas(cvs[i]), reshape(ig[id], 32, 32).map(x => x.map(xi => [Math.floor(xi)])));
            let x = ig[id].map(ii => ii / 255);
            for (let j = 0; j < ids.length; j++) {
                try {
                    let prob = activate_nn(x, w[j], [re_lu, re_lu, soft_max]);
                    score[j] += (team == i ? 2 : 1) * prob[i];
                    msg[j] += arg_max(prob);
                }
                catch (e) {
                    msg[j] += "-1-1-1";
                }
            }
        }
    }
    let leader = get_br();
    let order = arg_sort(score, false);
    for (let i = 0; i < ids.length; i++) leader += score[order[i]].toFixed(4) + " ... " + msg[order[i]] + " ... \"" + ids[order[i]] + "\" ... " + get_br();
    set_str(leader + get_br(), lds);
    set_str(clamp(cur + 1, 0, tot - 1), item);
    set_str(tot, out);
}

export function classify_image_page(weights = "@weights", images = "@image", out = "@out", plots = "@plot") {
    let w = get_weights(weights, [rep(0, 1024, 32), rep(0, 32, 6), rep(0, 6, 3)], false, true);
    let ig = get_mat(images, rep(0, 3, 1024), false, true);
    let cvs = plots.split(",");
    for (let i = 0; i < cvs.length; i++) {
        if (i < ig.length) put_pixel(...get_canvas(cvs[i]), reshape(ig[i], 32, 32).map(x => x.map(xi => [Math.floor(xi * 255)])));
    }
    let prob = activate_vec(ig, w, activate_nn, [re_lu, re_lu, soft_max]);
    let pred = prob.map(p => arg_max(p));
    let os = out.split(",");
    if (os.length == 2) {
        set_str(mat_to_str_line(prob, 4), os[0]);
        set_str(vec_to_str_line(pred, 0), os[1]);
    }
    else if (os.length == 1) set_str(mat_to_str_line(pred, 4), os[0]);
}

export function soccer_page(canvas = "@plot", net = "@comp_net", against = "example") {
    let obj = [];
    let nr = 4;
    let nc = 5;
    let ip1 = [1, 1];
    let ip2 = [3, 2];
    let mvs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    let of1 = [0.25, -0.25];
    let of2 = [-0.25, -0.25];
    let grid = rep(0, nr, nc);
    let p1n = "smirk";
    let p2n = "hamster";
    let bn = "soccer";
    let nets = [];
    let name = [];
    let icon = [];
    let opp = get_str(against, "auto");
    if (net) {
        let submit = load_competition(net);
        for (let i = 0; i < submit[0].length; i++) {
            name.push(submit[0][i]);
            icon.push(submit[1][i]);
            nets.push(submit[2][i]);
        }
    }
    let points = rep(0, name.length);
    let field = { type: "grid", mat: grid, x0: -0.5, y0: -0.5, x1: nc - 0.5, y1: nr - 0.5 };
    let board = { type: "rect", x0: nc, y0: -0.5, x1: nc + 2, y1: nr - 0.5, color: "white" };
    let score = { type: "text", x: nc + 1, y: 0.5 * (nr - 1), txt: "0 : 0", p1: 0, p2: 0 };
    let g1 = { type: "rect", x0: -0.6, y0: 0.5, x1: -0.4, y1: nr - 1.5, color: "blue" };
    let g2 = { type: "rect", x0: nc - 0.6, y0: 0.5, x1: nc - 0.4, y1: nr - 1.5, color: "red" };
    let p1 = { type: "icon", dx: 0.5, pts: [ip1], txt: ":" + p1n + ":" };
    let p2 = { type: "icon", dx: 0.5, pts: [ip2], txt: ":" + p2n + ":" };
    let ball = { type: "icon", ply: 1, dx: 0.125, pts: [vec_add(ip1, of1)], txt: ":" + bn + ":" };
    obj.push(field, board, score, g1, g2, p1, p2, ball);
    let move = function (p1, p2, ball, m1, m2) {
        let op1 = vec_add(p1, m1);
        let op2 = vec_add(p2, m2);
        let np1 = clamp(op1, [0, 0], [nc - 1, nr - 1]);
        let np2 = clamp(op2, [0, 0], [nc - 1, nr - 1]);
        let out = [np1, np2, [ball, 0]];
        if (op1[0] > nc - 1 && op1[1] >= 1 && op1[1] <= nr - 2) {
            out[0] = ip1;
            out[1] = ip2;
            out[2] = [rand_int(1, 2), 1];
        }
        else if (op2[0] < 0 && op2[1] >= 1 && op2[1] <= nr - 2) {
            out[0] = ip1;
            out[1] = ip2;
            out[2] = [rand_int(1, 2), 2];
        }
        else if (vec_close(np1, np2, 0)) {
            if (vec_close(np1, p1, 0) || vec_close(np2, p2, 0)) {
                out[0] = p1;
                out[1] = p2;
            }
            if (rand() < 0.5) {
                out[0] = np1;
                out[1] = p2;
            }
            else {
                out[0] = p1;
                out[1] = np2;
            }
            out[2][0] = 3 - ball;
        }
        else if (vec_close(np1, p2, 0) && vec_close(np2, p1, 0)) {
            out[2][0] = 3 - ball;
        }
        else if (vec_close(np1, p2, 0) || vec_close(np2, p1, 0)) {
            if (rand() < 0.5) out[2][0] = 3 - ball;
        }
        return out;
    }
    let auto = function (p1, p2, ball) {
        if (ball == 1) {
            let dx = p1[0] - p2[0];
            let dy = p1[1] - p2[1];
            if (Math.abs(dx) + Math.abs(dy) == 1) return [dx, dy];
            else if (Math.abs(dx) > Math.abs(dy)) return [Math.sign(dx) || rand_sign(), 0];
            else return [0, Math.sign(dy) || rand_sign()];
        }
        else {
            if (p1[1] == p2[1] && p1[0] == p2[0] - 1) return [0, rand_sign()];
            else if (p2[1] < 1) return [0, 1];
            else if (p2[1] > nr - 2) return [0, -1];
            else return [-1, 0];
        }
    }
    let rado = function () {
        return rand_elem([[0, 1], [0, -1], [-1, 0], [1, 0]]);
    }
    let click = function (obj, line) {
        let ind = get_num(canvas + "_ind", 0);
        if (ind < name.length) set_str(name[ind] + " " + get_emoji(icon[ind]), canvas + "_play");
        let rep = nets.length ? get_num(canvas + "_step", 1) : 1;
        let cur = get_num(canvas + "_cur", 0);
        let total = get_num(canvas + "_total", 100);
        cur = Math.min(cur + rep, total);
        set_str(cur, canvas + "_cur");
        p1.txt = ":" + icon[ind] + ":";
        for (let t = 0; t < rep; t++) {
            let mv = [0, 0];
            if (nets.length) {
                let act = activate_nn([...p1.pts[0], ...p2.pts[0], ball.ply], nets[ind], [re_lu, re_lu, soft_max]);
                if (act && act.length == 4) mv = rand_dist(act, [[1, 0], [-1, 0], [0, -1], [0, 1]]);
                else mv = rand_elem([[1, 0], [-1, 0], [0, -1], [0, 1]]);
            }
            else {
                let pt = line[0];
                let dx = pt.x - p1.x;
                let dy = pt.y - p1.y;
                if (Math.abs(dx) < Math.abs(dy)) mv = [0, Math.sign(dy)];
                else mv = [Math.sign(dx), 0];
            }
            if (vec_close(mv, [0, 0], 0)) mv = rand_elem(mvs);
            let out = move(p1.pts[0], p2.pts[0], ball.ply, mv, opp == "auto" ? auto(p1.pts[0], p2.pts[0], ball.ply) : rado());
            p1.pts[0] = out[0];
            p2.pts[0] = out[1];
            ball.ply = out[2][0];
            if (ball.ply == 1) ball.pts[0] = vec_add(p1.pts[0], of1);
            else ball.pts[0] = vec_add(p2.pts[0], of2);
            p1.up = true;
            p2.up = true;
            ball.up = true;
            if (out[2][1] == 1) score.p1 += 1;
            else if (out[2][1] == 2) score.p2 += 1;
            score.txt = score.p1 + " : " + score.p2;
        }
        if (cur == total) {
            points[ind] = score.p1;
            let arg = arg_sort(points, false);
            let txt = get_br() + "";
            for (let i = 0; i < name.length; i++) txt += points[arg[i]] + " ... " + get_emoji(icon[arg[i]]) + " ... " + name[arg[i]] + " ... " + get_br();
            set_str(txt, "leader");
            set_str(0, canvas + "_cur");
            set_str((ind + 1) % name.length, canvas + "_ind");
            score.p1 = 0;
            score.p2 = 0;
            p1.pts[0] = ip1;
            p2.pts[0] = ip2;
            ball.ply = rand_int(1, 2);
            if (ball.ply == 1) ball.pts[0] = vec_add(p1.pts[0], of1);
            else ball.pts[0] = vec_add(p2.pts[0], of2);
        }
    }
    set_state("custom", canvas, click);
    two_paint(canvas, obj);
}

export function sample_poly(p = [], n = 10) {
    let m = p.length;
    let d = p[0] ? p[0].length : 1;
    let out = rep(0, n, d);
    if (m < 1) return out;
    else if (m < 2) {
        for (let i = 0; i < n; i++) out[i] = p[0];
        return out;
    }
    let c = rep(0, m);
    let s = rep(0, m);
    for (let i = 0; i < m - 1; i++) {
        let l = dist(p[i], p[i + 1]);
        s[i] = l;
        c[i + 1] = c[i] + l;
    }
    let t = c[m - 1];
    let j = 0;
    for (let i = 0; i < n; i++) {
        let ti = (t * i) / (n - 1);
        while (j + 1 < m && c[j + 1] < ti) j++;
        let r = s[j] ? (ti - c[j]) / s[j] : 0;
        out[i] = lerp(p[j], p[j + 1], r);
    }
    out[n - 1] = p[m - 1];
    return out;
}

export function sample_matrix(size = [[2, 2], [2, 2]], comment = "") {
    let out = "";
    let nt = size.length;
    for (let i = 0; i < nt; i++) {
        let n = size[i][0];
        let nr = clamp(n, 1, 3);
        if (i > 0) out += "\n-----\n";
        for (let j = 0; j < nr; j++) {
            let m = size[i][1];
            let nc = clamp(m, 1, 4);
            if (j > 0) out += "\n";
            if (nr < n && j == 1) out += "..., ..., ..., ...";
            else {
                for (let k = 0; k < nc; k++) {
                    if (k > 0) out += ", ";
                    if (nc < m && k == 2) out += "...";
                    else out += "0";
                }
            }
            if (comment && j == nr - 1) out += " " + comment + " " + n + " x " + m + " matrix";
        }
    }
    return out.trim();
}

export function tsp(pts = [[0, 0]], algo = "", pair = []) {
    let n = pts.length;
    let p = pair.length ? pair : pair_dist(pts);
    let order = [];
    let dist = 0;
    let arg = -1;
    if (algo == "") {
        let out = [];
        if (pts.length < 7) out = list_perm(pts.length);
        else out = [tsp(pts, "NN", p), tsp(pts, "CI", p)];
        let total = rep(0, out.length);
        for (let i = 0; i < out.length; i++) {
            for (let j = 0; j < n; j++) {
                total[i] += p[out[i][j]][out[i][(j + 1) % n]];
            }
        }
        return out[arg_min(total)];
    }
    else if (algo = "NN") {
        let start = 0;
        for (let i = 1; i < n; i++) {
            if (pts[i][0] < pts[start][0] || (pts[i][0] == pts[start][0] && pts[i][1] < pts[start][1])) start = i;
        }
        order = [start];
        for (let i = 1; i < n; i++) {
            dist = -1;
            arg = -1;
            for (let j = 0; j < n; j++) {
                if (!order.includes(j)) {
                    if (arg < 0 || p[order[i - 1]][j] < dist) {
                        dist = p[order[i - 1]][j];
                        arg = j;
                    }
                }
            }
            order.push(arg);
        }
    }
    else if (algo == "CI") {
        let cur = 0;
        order = [0, 1];
        for (let i = 2; i < n; i++) {
            dist = 0;
            arg = -1;
            for (let j = 0; j < i; j++) {
                cur = -p[order[j]][order[(j + 1) % i]] + p[order[j]][i] + p[order[(j + 1) % i]][i];
                if (arg == -1 || cur < dist) {
                    dist = cur;
                    arg = j;
                }
            }
            order.splice(arg, 0, i);
        }
    }
    return order;
}

export function add_line(ctx, from = [0, 0], too = [0, 0], color = "black", thick = 1, arrow = "") {
    if (from.length == 2 && too.length == 2 && (from[0] != too[0] || from[1] != too[1])) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(too[0], too[1]);
        ctx.lineWidth = thick;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.closePath();
        if (arrow.includes("->")) {
            let angle = Math.atan2(too[1] - from[1], too[0] - from[0]);
            let head = Math.max(10, 5 * thick);
            let x = too[0] - head * Math.cos(angle - Math.PI / 6);
            let y = too[1] - head * Math.sin(angle - Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(too[0], too[1]);
            ctx.lineTo(x, y);
            x = too[0] - head * Math.cos(angle + Math.PI / 6);
            y = too[1] - head * Math.sin(angle + Math.PI / 6);
            ctx.lineTo(x, y);
            ctx.lineTo(too[0], too[1]);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.closePath();
        }
        if (arrow.includes("<-")) {
            let angle = Math.atan2(from[1] - too[1], from[0] - too[0]);
            let head = Math.max(10, 5 * thick);
            let x = from[0] - head * Math.cos(angle - Math.PI / 6);
            let y = from[1] - head * Math.sin(angle - Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(from[0], from[1]);
            ctx.lineTo(x, y);
            x = from[0] - head * Math.cos(angle + Math.PI / 6);
            y = from[1] - head * Math.sin(angle + Math.PI / 6);
            ctx.lineTo(x, y);
            ctx.lineTo(from[0], from[1]);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.closePath();
        }
        ctx.restore();
    }
}

export function add_poly(ctx, pts = [[0, 0]], color = "black", fill = "", thick = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (fill) ctx.closePath();
    ctx.lineWidth = Math.abs(thick);
    ctx.strokeStyle = color;
    ctx.stroke();
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(thick > 0 ? "nonzero" : "evenodd");
    }
    ctx.restore();
}

export function add_point(ctx, pos = [0, 0], txt = "", r = -1, color = "lightblue") {
    let rad = r <= 0 ? 15 : r;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos[0], pos[1], rad, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "black";
    ctx.stroke();
    ctx.closePath();
    ctx.restore();
    if (txt) add_text(ctx, txt, pos, "black", rad / txt.length);
}

export function add_text(ctx, text = "", pos = [0, 0], color = "black", size = 10, center = true) {
    ctx.save();
    if (center) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
    }
    ctx.font = size + "px sans serif";
    ctx.fillStyle = color;
    ctx.fillText(text, pos[0], pos[1]);
    ctx.restore();
}

export function add_grid(cvs, ctx, x = [100, 20], y = [100, 20], edge = 50) {
    ctx.save();
    ctx.strokeStyle = "lightgray";
    let dx = Math.max(x[0] || 100, 1);
    let dy = Math.max(y[0] || 100, 1);
    let ddx = Math.max(x[1] || 20, 1);
    let ddy = Math.max(y[1] || 20, 1);
    for (let i = edge; i <= cvs.width - edge; i = i + ddx) add_line(ctx, [i, edge], [i, cvs.height - edge], "lightgray");
    for (let i = edge; i <= cvs.height - edge; i = i + ddy) add_line(ctx, [edge, i], [cvs.width - edge, i], "lightgray");
    ctx.lineWidth = 2;
    ctx.strokeStyle = "darkgray";
    let i = edge;
    let end = false;
    while (!end) {
        if (i >= cvs.width - edge) end = true;
        add_line(ctx, [i, edge], [i, cvs.height - edge], "darkgray");
        add_text(ctx, String(i), [i, cvs.height - 0.5 * edge], "darkgray", 0.25 * edge);
        i = Math.min(i + dx, cvs.width - edge);
    }
    i = edge;
    end = false;
    while (!end) {
        if (i >= cvs.height - edge) end = true;
        add_line(ctx, [edge, i], [cvs.width - edge, i], "darkgray");
        add_text(ctx, String(i), [0.5 * edge, i], "darkgray", 0.25 * edge);
        i = Math.min(i + dy, cvs.height - edge);
    }
    ctx.restore();
}

export function add_curve(ctx, pts = [[0, 0]], color = "black", thick = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length == 1) add_point(ctx, pts[0], "", thick, color);
    else if (pts.length == 2) ctx.lineTo(pts[1][0], pts[1][1]);
    else if (pts.length == 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    else ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
    ctx.lineWidth = thick;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.closePath();
    ctx.restore();
}

export function add_cat_curve(ctx, pts = [[0, 0]], color = "black", thick = 1, close = false) {
    ctx.save();
    let lc = [];
    if (is_vec(color)) lc = color;
    else lc = [color];
    let lt = [];
    if (is_vec(thick)) lt = thick;
    else lt = [thick];
    let n = pts.length;
    for (let i = 0; i < n; i++) {
        let c1 = [0, 0];
        let c2 = [0, 0];
        let prev = close ? (i - 1 + n) % n : Math.max(0, i - 1);
        let next = close ? (i + 1) % n : Math.min(n - 1, i + 1);
        let after = close ? (i + 2) % n : Math.min(n - 1, i + 1);
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        c1[0] = pts[i][0] + 0.5 / 3 * (pts[next][0] - pts[prev][0]);
        c1[1] = pts[i][1] + 0.5 / 3 * (pts[next][1] - pts[prev][1]);
        c2[0] = pts[next][0] - 0.5 / 3 * (pts[after][0] - pts[i][0]);
        c2[1] = pts[next][1] - 0.5 / 3 * (pts[after][1] - pts[i][1]);
        ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], pts[next][0], pts[next][1]);
        ctx.lineWidth = lt[i];
        ctx.strokeStyle = lc[i];
        ctx.stroke();
    }
    ctx.restore();
}

export function add_mouse(cvs, ctx, fun, seq = false, ref = true) {
    let rect = cvs.getBoundingClientRect();
    let xs = 1;
    let ys = 1;
    let xy = [];
    cvs.addEventListener("mousedown", function (e) {
        xy.length = 0;
        rect = cvs.getBoundingClientRect();
        xs = cvs.width / rect.width;
        ys = cvs.height / rect.height;
        let x = Math.round((e.clientX - rect.left) * xs);
        let y = Math.round((e.clientY - rect.top) * ys);
        xy.push([x, y]);
    });
    if (seq) {
        cvs.addEventListener("mousemove", function (e) {
            let x = Math.round((e.clientX - rect.left) * xs);
            let y = Math.round((e.clientY - rect.top) * ys);
            xy.push([x, y]);
        });
    }
    cvs.addEventListener("mouseup", function (e) {
        let x = Math.round((e.clientX - rect.left) * xs);
        let y = Math.round((e.clientY - rect.top) * ys);
        xy.push([x, y]);
        if (ref) ctx.reset();
        fun(cvs, ctx, xy);
    });
    fun(cvs, ctx, [[-1, -1], [-1, -1]]);
}

export function mat_neighbor(x = [0, 0], size = [2, 2], diag = false, dx = 1, zero = [0, 0]) {
    let n = [];
    let cx = [[0, dx], [dx, 0], [0, -dx], [-dx, 0]];
    if (diag) cx.push([dx, dx], [dx, -dx], [-dx, dx], [-dx, -dx]);
    for (let i = 0; i < cx.length; i++) {
        if (x[0] + cx[i][0] >= zero[0] && x[0] + cx[i][0] < size[0] + 0.5 * dx && x[1] + cx[i][1] >= zero[0] && x[1] + cx[i][1] < size[1] + 0.5 * dx) n.push([clamp(x[0] + cx[i][0], zero[0], size[0]), clamp(x[1] + cx[i][1], zero[1], size[1])]);
    }
    return n;
}

export function pixel_neighbors(pixel, start = [0, 0]) {
    let n = [];
    if (start[0] > 0) n.push([start[0] - 1, start[1]]);
    if (start[1] > 0) n.push([start[0], start[1] - 1]);
    if (start[0] < pixel.length - 1) n.push([start[0] + 1, start[1]]);
    if (start[1] < pixel[start[0]].length - 1) n.push([start[0], start[1] + 1]);
    return n;
}

export function flood_fill(pixel, start = [0, 0], color = [255, 0, 0, 255], tol = 0, cur = []) {
    if (!cur || !cur.length) flood_fill(pixel, start, color, tol, clone(pixel[start[0]][start[1]]));
    else {
        let q = [start];
        let visited = rep(false, pixel.length, pixel[0].length);
        visited[q[0][0]][q[0][1]] = true;
        let it = 0;
        let max = pixel.length * pixel[0].length;
        while (q.length && it < max) {
            pixel[q[0][0]][q[0][1]] = clone(color);
            let succ = pixel_neighbors(pixel, q[0]);
            for (let s of succ) {
                if (!visited[s[0]][s[1]] && dist(pixel[s[0]][s[1]], cur, 1) <= tol) {
                    visited[s[0]][s[1]] = true;
                    q.push(s);
                }
            }
            q.splice(0, 1);
            it++;
        }
    }
}

export function find_pt(x = [[0, 0]], y = [0, 0], r = 15) {
    let rad = r <= 0 ? 15 : r;
    let d = x.map(xi => dist_sq(xi, y));
    let arg = arg_min(d);
    if (d[arg] < rad * rad) return arg;
    else return -1;
}

export function find_ln(x = [[[0, 0], [1, 1]]], y = [0, 0], r = 15) {
    let rad = r <= 0 ? 15 : r;
    let d = x.map(xi => dist_from_point_to_line(y, xi[0], xi[1], false, true));
    let arg = arg_min(d);
    if (d[arg] < rad) return arg;
    else return -1;
}

export function poly_to_ln(x = [[0, 0]]) {
    let ln = [];
    let n = x.length;
    for (let i = 0; i < n; i++) ln.push([x[i], x[(i + 1) % n]]);
    return ln;
}

export function rand_pts(x = [0, 1, 0.1], y = [0, 1, 0.1], n = -1, order = false) {
    if (n <= 1) return [rand_int_by(x[0], x[1], x[2]), rand_int_by(y[0], y[1], y[2])];
    let res = [];
    let cur = 0;
    let ct = 0;
    while (cur < n && ct < n * 10) {
        let x0 = rand_pts(x, y);
        if (res.every(p => p[0] != x0[0] || p[1] != x0[1])) {
            res.push(x0);
            cur++;
        }
    }
    if (order) {
        let ord = tsp(res);
        let out = [];
        for (let i = 0; i < n; i++) out.push(res[ord[i]]);
        return out;
    }
    else return res;
}

// Recycle the code

export function move_span(name = "", cur = "", up = "true", from = "1", too = "6") {
    let f = get_num(from, 1);
    let t = get_num(too, 6);
    let c = get_num(cur, f);
    let n = c + (get_boo(up) ? -1 : 1);
    if (n < f) n = t;
    else if (n > t) n = f;
    let sf = name.replace("?", String(c));
    let df = name.replace("?", String(n));
    let s = get_str(sf, "", true);
    let d = get_str(df, "", true);
    set_str(d, sf);
    set_str(s, df);
}

export function dot_page(a = "@a", b = "@b", c = "@c", ta = "m", tb = "m", e = "f") {
    let ev = get_boo(e);
    let ma = (ta == "v" ? get_vec(a, [0], ev) : get_mat(a, [[0]], ev));
    let mb = (tb == "v" ? get_vec(b, [0], ev) : get_mat(b, [[0]], ev));
    let mc = dot(ma, mb);
    set_str(is_mat(mc) ? mat_to_str_line(mc, 4) : vec_to_str_line(mc, 4), c);
}

/**
 * Sample a list of items
 * @param {any[]} x The list 
 * @param {number} n The number of samples 
 * @param {boolean} order Whether in order 
 * @param {boolean} replace Whether with replacement
 * @param {number} start The starting index
 * @returns {any}
 */
export function sample(x = [0], n = 1, order = false, replace = false, start = 0) {
    let y = [];
    if (order) {
        let every = Math.max(Math.floor((x.length - 1 - start) / (n - 1)), 1);
        let cur = start;
        for (let i = 0; i < n; i++) {
            y.push(x[cur]);
            if (i < n - 2) cur += every;
            else cur = x.length - 1;
        }
    }
    else if (replace) y = rand_elem(x, n);
    else y = shuffle(clone(x)).slice(0, n);
    return y;
}

/**
 * Random subsequence
 * @param {any[]} x List
 * @param {number} n Number of elements
 * @param {boolean} wrap Whether to wrap around 
 */
export function rand_sub_seq(x = [0], n = 1, wrap = true) {
    let m = x.length;
    let nt = Math.min(n, m);
    let s = wrap ? rand_int(0, m - 1) : rand_int(0, m - nt - 1);
    let y = [];
    for (let i = 0; i < nt; i++) y.push(x[(s + i) % m]);
    return y;
}

/**
 * Find the quadrant
 * @param {number[]} pt The point 
 * @param {number[]} center The origin
 * @param {any[]} list The list of quadrant names ++, -+, --, +-
 * @returns {any}
 */
export function quadrant(pt = [0, 0], center = [0, 0], list = [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    let dx = pt[0] - center[0];
    let dy = pt[1] - center[1];
    let ind = -1;
    if (dx >= 0 && dy >= 0) ind = 0;
    else if (dx < 0 && dy >= 0) ind = 1;
    else if (dx < 0 && dy < 0) ind = 2;
    else if (dx >= 0 && dy < 0) ind = 3;
    return list.length == 4 ? list[ind] : ind;
}

export function create_track_page(center = "10", radius = "1", out = "output", min = "-1", max = "1", plot = "false") {
    let n = get_num(center, 0);
    let r = get_num(radius, 1);
    let mn = get_num(min, -1);
    let mx = get_num(max, 1);
    let track = [];
    if (n < 3) {
        track = get_mat(center, reg_polygon(0, 0, 1, 3), false);
        if (track.length > 100 && r < 0.1) track = sample(track, 100, true, false, 1);
        else if (track.length > 100 && r >= 0.1) track = sample(rand_sub_seq(track, 100, true), 10, true, false, 1);
        track = get_col(track, [0, 1]);
    }
    else track = reg_polygon(0, 0, 1, n);
    let ext = ext_by_col(track);
    r = scale_length_to(r, -1, 1, Math.min(ext[0][0], ext[1][0]), Math.max(ext[0][1], ext[1][1]));
    ext[0][0] -= r;
    ext[0][1] += r;
    ext[1][0] -= r;
    ext[1][1] += r;
    let left = [];
    let right = [];
    let perp = [[0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < track.length; i++) {
        perp[0] = vec_add(track[i], track[(i + 1) % track.length], -1, 1);
        perp[1] = vec_add(track[i], track[(i - 1 + track.length) % track.length], 1, -1);
        perp[2] = vec_add([-perp[0][1], perp[0][0]], [-perp[1][1], perp[1][0]], 0.5, 0.5);
        left.push(vec_add(track[i], unit_vec(perp[2], r), 1, 1));
        right.push(vec_add(track[i], unit_vec(perp[2], r), 1, -1));
    }
    if (get_boo(plot, false)) {
        let obj = [];
        obj.push({ type: "rect", x0: ext[0][0], y0: ext[1][0], x1: ext[0][1], y1: ext[1][1], c0: "black" });
        obj.push({ type: "poly", pts: track, c0: "black" });
        obj.push({ type: "poly", pts: left, c0: "red" });
        obj.push({ type: "poly", pts: right, c0: "blue" });
        two_paint("@track", obj);
    }
    let txt = "";
    for (let i = 0; i < track.length; i++) {
        txt += vec_to_str_line(scale_vec([left[i][0], left[i][1], left[(i + 1) % track.length][0], left[(i + 1) % track.length][1]], [...ext, ...ext], [mn, mx]), 4) + "\n";
        txt += vec_to_str_line(scale_vec([right[i][0], right[i][1], right[(i + 1) % track.length][0], right[(i + 1) % track.length][1]], [...ext, ...ext], [mn, mx]), 4) + "\n";
    }
    set_str(txt.trim(), out);
}

export function short_title(str = "", n = 2, upper = true) {
    let words = str.split(/\s+/);
    let first = words.map(x => x.charAt(0)).join("");
    let title = n > 0 ? first.slice(0, n) : first;
    return upper ? title.toUpperCase() : title;
}

export function three_dice_page(out = "dice", list = "@list", label = "") {
    let names = get_set_str(list, "1\n2\n3\n4\n5\n6").split("\n");
    rand_seed(names.join(""));
    let faces = rep("-", 6);
    let txt = "";
    for (let i = 0; i < 6; i++) {
        if (i < names.length) {
            faces[i] = short_title(names[i], 2, true);
            txt += faces[i] + " : " + names[i] + get_br();
        }
        else txt += "- : -" + get_br();
    }
    set_str(txt.trim(), label);
    let obj = [];
    let cube = {};
    let oo = get_canvas_objects(out);
    if (oo.length) cube = get_object_by_type(oo, "cube");
    else {
        cube = { type: "cube", x: 0, y: 0, z: 0, r: 0.75, text: faces, c0: "green", c1: "lightgreen" };
        obj.push(cube);
    }
    let ns = 10;
    let nc = 20;
    let spin = 0;
    let cur = 0;
    let axa = [1, 0, 0, 0];
    let axi = [1, 0, 0];
    let step = function () {
        if (spin < ns) {
            [cube.rx, cube.ry, cube.rz] = axa.slice(0, 3);
            if (cur < nc) {
                cur++;
                axa = add_axis_angle(axa, [...axi, Math.PI / 2 / nc]);
                cube.rt0 = axa[3];
                cube.up = true;
            }
            else {
                spin++;
                cur = 0;
                axi = rand_basis_vec(3).map(x => x * rand_sign());
            }
        }
    }
    set_func(out, step);
    three_paint(out, obj);
}

export function axis_angle_to_quater(a = [1, 0, 0, 0]) {
    let t = a[3];
    let st = Math.sin(t / 2);
    return [Math.cos(t / 2), a[0] * st, a[1] * st, a[2] * st];
}

export function quater_to_axis_angle(q = [1, 0, 0, 0]) {
    let t = 2 * Math.acos(q[0]);
    let s = Math.sin(t / 2);
    if (s == 0) return [[1, 0, 0], 0];
    else return [q[1] / s, q[2] / s, q[3] / s, t];
}

export function quater_mult(q1 = [1, 0, 0, 0], q2 = [1, 0, 0, 0]) {
    let w = q1[0] * q2[0] - q1[1] * q2[1] - q1[2] * q2[2] - q1[3] * q2[3];
    let x = q1[0] * q2[1] + q1[1] * q2[0] + q1[2] * q2[3] - q1[3] * q2[2];
    let y = q1[0] * q2[2] - q1[1] * q2[3] + q1[2] * q2[0] + q1[3] * q2[1];
    let z = q1[0] * q2[3] + q1[1] * q2[2] - q1[2] * q2[1] + q1[3] * q2[0];
    return [w, x, y, z];
}

export function add_axis_angle(a1 = [1, 0, 0, 0], a2 = [1, 0, 0, 0]) {
    let q1 = axis_angle_to_quater(a1);
    let q2 = axis_angle_to_quater(a2);
    let q3 = quater_mult(q1, q2);
    return quater_to_axis_angle(q3);
}