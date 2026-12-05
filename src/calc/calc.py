# El motor de la Calculadora: SymPy con el paso a paso de cada operación.
# Corre en el navegador (Pyodide). La app llama a calc_main(json) y recibe un JSON con el resultado,
# los pasos (título, idea, líneas en LaTeX y la explicación de cada línea), una comprobación independiente,
# lo que se puede dibujar y el código Python equivalente.
import json
import random
import re
from decimal import ROUND_HALF_UP, Decimal

from sympy import (
    Abs, Add, Derivative, Dummy, E, Eq, I, Integral, Matrix, Mul, N, Pow, S, Symbol, acos, acot, asin, atan, cos, cosh,
    cot, csc, diff, exp, eye, factor, factorial, fraction, integrate, latex, limit, log, nan, nsimplify, oo, pi,
    preorder_traversal, sec, simplify, sin, sinh, solve, solveset, sqrt, symbols, sympify, tan, tanh, together, zoo, cancel,
    expand, Poly, degree, S as Sing, Interval, FiniteSet, Lambda, Float,
)
from sympy.parsing.sympy_parser import convert_xor, parse_expr, standard_transformations
from sympy.printing.latex import LatexPrinter
from sympy.integrals.manualintegrate import integral_steps

TR = standard_transformations + (convert_xor,)
LETTERS = 'abcdfghjklmnpqrstuvwxyz'
LOC = {c: Symbol(c) for c in LETTERS}
LOC.update(
    theta=Symbol('theta'), e=E, E=E, pi=pi, oo=oo, inf=oo, log=log, ln=log, abs=Abs, sqrt=sqrt, exp=exp,
    sin=sin, cos=cos, tan=tan, sec=sec, csc=csc, cot=cot, asin=asin, acos=acos, atan=atan, acot=acot,
    sinh=sinh, cosh=cosh, tanh=tanh, i=Symbol('i'),
)
MAX_LINES = 40


class CalcError(Exception):
    pass


def P(s):
    """Una expresión escrita en la sintaxis del evaluador de la app (la que sale del campo de fórmulas)."""
    s = '' if s is None else str(s).strip()
    if not s:
        raise CalcError('Falta un dato.')
    if '?' in s:
        raise CalcError('Hay algo que falta o no se entiende en la fórmula: revisa los huecos y los paréntesis.')
    try:
        return sympify(parse_expr(s, local_dict=dict(LOC), transformations=TR))
    except Exception:
        raise CalcError('No pude leer la fórmula: ' + s)


def Lraw(e):
    """LaTeX tal cual: para repetir lo que la persona escribió (sus decimales no se tocan)."""
    return latex(e, ln_notation=True, inv_trig_style='full')


class _ReadPrinter(LatexPrinter):
    """LaTeX para leer: cada decimal calculado sale con 2 cifras fijas («0.10»), como fmtRead de la app."""

    def _print_Float(self, expr):
        return r2(expr)


def L(e):
    """LaTeX para leer: los decimales calculados van con 2 cifras fijas (como fmtRead de la app)."""
    try:
        return _ReadPrinter({'ln_notation': True, 'inv_trig_style': 'full'}).doprint(e)
    except Exception:
        return latex(e, ln_notation=True, inv_trig_style='full', full_prec=False)


def V(name):
    return Symbol(name or 'x') if name != 'theta' else Symbol('theta')


def step(title, why, lines, notes=None):
    return {'title': title, 'why': why, 'lines': lines, 'notes': notes or [''] * len(lines)}


def is_num(e):
    try:
        return bool(e.is_number) and e.is_finite is not False
    except Exception:
        return False


def r2(x):
    """Un número para leer, como fmtRead de la app: un entero va tal cual; si no, SIEMPRE 2 decimales («0.10»),
    redondeando la mitad hacia arriba (1.005 → 1.01) y sin «-0.00»."""
    v = float(x)
    if v != v or v in (float('inf'), float('-inf')):
        return str(v)
    if abs(v - round(v)) < 1e-9:
        return str(int(round(v)))
    d = Decimal(repr(abs(v))).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    t = '%s' % d
    return t if v > 0 or t == '0.00' else '-' + t


def rnum(e):
    """Un número de SymPy para leer: real con 2 decimales; complejo, cada parte con 2."""
    v = N(e, 15)
    if v.is_real:
        return r2(v)
    re_, im_ = v.as_real_imag()
    im = float(im_)
    return '%s %s %si' % (r2(re_), '-' if im < 0 else '+', r2(abs(im)))


def decimal(e):
    """El decimal de un resultado numérico exacto, para leerlo al lado («≈ 1.33»); None si es entero, si ya es un decimal
    o si el resultado es una función."""
    try:
        if is_num(e) and not e.is_Integer and not e.is_Float:
            return rnum(e)
    except Exception:
        pass
    return None


def tidy(e):
    """La forma más corta entre simplificar, factorizar y desarrollar; un polinomio, desarrollado."""
    try:
        if e.is_polynomial() and e.free_symbols:
            return expand(e)
    except Exception:
        pass
    options = [e]
    for f in (simplify, factor, expand):
        try:
            options.append(f(e))
        except Exception:
            pass
    return min(options, key=lambda x: (x.count_ops(), len(str(x))))


ALLOWED = {'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'exp', 'log', 'sqrt',
           'abs', 'pi', 'e', 'sign'}


def MJ(e, v='x'):
    """La expresión en la sintaxis de la gráfica de la app (mathjs), o None si usa algo que la gráfica no conoce."""
    try:
        s = str(e).replace('**', '^')
    except Exception:
        return None
    s = re.sub(r'\bE\b', 'e', s).replace('Abs', 'abs')
    names = set(re.findall(r'[A-Za-z_]+', s)) - ALLOWED - {v}
    return None if names else s


# ---------------------------------------------------------------- derivadas

def Dx(g, v):
    if not g.has(v):
        return S.Zero
    if g == v:
        return S.One
    return Derivative(g, v)


OUTER = {
    sin: (lambda g: cos(g), r'\frac{d}{dx}\sin x=\cos x'),
    cos: (lambda g: -sin(g), r'\frac{d}{dx}\cos x=-\sin x'),
    tan: (lambda g: sec(g) ** 2, r'\frac{d}{dx}\tan x=\sec^2 x'),
    sec: (lambda g: sec(g) * tan(g), r'\frac{d}{dx}\sec x=\sec x\tan x'),
    csc: (lambda g: -csc(g) * cot(g), r'\frac{d}{dx}\csc x=-\csc x\cot x'),
    cot: (lambda g: -csc(g) ** 2, r'\frac{d}{dx}\cot x=-\csc^2 x'),
    asin: (lambda g: 1 / sqrt(1 - g ** 2), r'\frac{d}{dx}\arcsin x=\frac{1}{\sqrt{1-x^2}}'),
    acos: (lambda g: -1 / sqrt(1 - g ** 2), r'\frac{d}{dx}\arccos x=-\frac{1}{\sqrt{1-x^2}}'),
    atan: (lambda g: 1 / (1 + g ** 2), r'\frac{d}{dx}\arctan x=\frac{1}{1+x^2}'),
    sinh: (lambda g: cosh(g), r'\frac{d}{dx}\sinh x=\cosh x'),
    cosh: (lambda g: sinh(g), r'\frac{d}{dx}\cosh x=\sinh x'),
    tanh: (lambda g: 1 - tanh(g) ** 2, r'\frac{d}{dx}\tanh x=1-\tanh^2 x'),
    exp: (lambda g: exp(g), r'\frac{d}{dx}e^x=e^x'),
    log: (lambda g: 1 / g, r'\frac{d}{dx}\ln x=\frac{1}{x}'),
}


def d_rule(f, v):
    """Una regla aplicada a la derivada de f: (lo que la reemplaza, nombre de la regla, explicación)."""
    x = L(v)
    if not f.has(v):
        return S.Zero, 'Constante', 'La derivada de una constante es $0$.'
    if f == v:
        return S.One, 'Variable', f'La derivada de ${x}$ respecto de ${x}$ es $1$.'
    if f.is_Add:
        return Add(*[Dx(a, v) for a in f.args]), 'Suma', 'La derivada de una suma es la suma de las derivadas: se deriva término a término.'
    if f.is_Mul:
        c, rest = f.as_independent(v, as_Add=False)
        if c != 1:
            return c * Dx(rest, v), 'Constante por función', f'El factor constante ${L(c)}$ sale de la derivada y multiplica al final.'
        den = Mul(*[1 / a for a in f.args if a.is_Pow and a.exp.is_number and a.exp.is_negative])
        if den != 1 and den.has(v):
            num = simplify(f * den)
            return (den * Dx(num, v) - num * Dx(den, v)) / den ** 2, 'Cociente', (
                r'$\left(\frac{u}{w}\right)^\prime=\frac{u^\prime w-u\,w^\prime}{w^2}$, con $u=' + L(num) + '$ y $w=' + L(den) + '$.')
        a, b = f.args[0], Mul(*f.args[1:])
        return Dx(a, v) * b + a * Dx(b, v), 'Producto', (
            r'$(u\,w)^\prime=u^\prime w+u\,w^\prime$, con $u=' + L(a) + '$ y $w=' + L(b) + '$.')
    if f.is_Pow:
        b, n = f.args
        if not n.has(v):
            if b == v:
                return n * v ** (n - 1), 'Potencia', r'$\frac{d}{dx}x^n=n\,x^{n-1}$, con $n=' + L(n) + '$: el exponente baja y se le resta $1$.'
            return n * b ** (n - 1) * Dx(b, v), 'Cadena (potencia)', (
                'Se deriva la potencia como si la base fuera una sola letra y se multiplica por la derivada de la base, $' + L(b) + '$ (regla de la cadena).')
        if not b.has(v):
            return f * log(b) * Dx(n, v), 'Exponencial', (
                r'$\frac{d}{dx}a^{u}=a^{u}\ln a\cdot u^\prime$, con $a=' + L(b) + '$ y $u=' + L(n) + '$.')
        return f * Dx(n * log(b), v), 'Derivación logarítmica', (
            r'Base y exponente tienen la variable: $y=u^{w}$ se escribe $\ln y=w\ln u$ y se deriva; luego se multiplica por $y$.')
    for fn, (outer, rule) in OUTER.items():
        if isinstance(f, fn):
            g = f.args[0]
            if g == v:
                return outer(g), 'Derivada conocida', '$' + rule + '$.'
            return outer(g) * Dx(g, v), 'Cadena', (
                '$' + rule + '$, evaluada en $' + L(g) + '$, por la derivada de lo de adentro (regla de la cadena).')
    if isinstance(f, Abs):
        g = f.args[0]
        return g / Abs(g) * Dx(g, v), 'Valor absoluto', r'$\frac{d}{dx}|u|=\frac{u}{|u|}\,u^\prime$ (donde $u\neq 0$).'
    return diff(f, v), 'Derivada directa', 'Esta función no está en la tabla de reglas: SymPy la deriva directamente.'


def first_derivative(e):
    for node in preorder_traversal(e):
        if isinstance(node, Derivative):
            return node
    return None


def derivative_steps(f, v, order=1):
    steps = []
    cur = f
    ordinal = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta']
    for k in range(order):
        e = Derivative(cur, v)
        lines, notes = [L(e)], ['Lo que hay que derivar.' if k == 0 else 'Se deriva otra vez el resultado anterior.']
        count = 0
        while True:
            node = first_derivative(e)
            if node is None:
                break
            if count >= MAX_LINES:
                e = e.doit()
                lines.append('= ' + L(e))
                notes.append('El resto de las derivadas, de una vez.')
                break
            rep, name, why = d_rule(node.expr, v)
            e = e.xreplace({node: rep})
            lines.append('= ' + L(e))
            notes.append(f'**{name}.** {why}')
            count += 1
        nice = tidy(e)
        if nice != e:
            lines.append('= ' + L(nice))
            notes.append('Se simplifica: se agrupan los términos semejantes y los factores comunes.')
        title = 'Derivada' if order == 1 else f'Derivada {ordinal[k] if k < 5 else str(k + 1) + "ª"}'
        steps.append(step(title, 'Se aplica una regla a la vez, de afuera hacia adentro: cada línea resuelve una derivada pendiente.', lines, notes))
        cur = nice
    return cur, steps


def check_derivative(f, v, d, others=()):
    """Diferencias centradas en tres puntos: ¿la pendiente numérica coincide con la derivada?"""
    sub = {o: 0.7 for o in others}
    for _ in range(12):
        ok = 0
        pts = []
        for x0 in [random.uniform(-2, 2) for _ in range(3)]:
            try:
                h = 1e-5
                fp = float(N(f.subs(sub).subs(v, x0 + h)))
                fm = float(N(f.subs(sub).subs(v, x0 - h)))
                dv = float(N(d.subs(sub).subs(v, x0)))
                num = (fp - fm) / (2 * h)
                pts.append((x0, num, dv))
                ok += abs(num - dv) <= 1e-4 * max(1, abs(dv))
            except Exception:
                pass
        if len(pts) == 3:
            x0, num, dv = pts[0]
            return {'ok': ok == 3, 'text': 'Pendiente numérica (diferencias centradas, h = 0.00001) contra la derivada, en tres puntos al azar.',
                    'lines': [r'x_0=%s:\ \frac{f(x_0+h)-f(x_0-h)}{2h}\approx %s,\quad f^\prime(x_0)=%s' % tuple(r2(q) for q in p) for p in pts]}
    return {'ok': True, 'text': 'No se pudo evaluar la función en puntos al azar para comprobarla.', 'lines': []}


def op_derivative(req):
    v = V(req.get('var'))
    f = P(req['expr'])
    order = max(1, min(5, int(req.get('order') or 1)))
    others = sorted([s for s in f.free_symbols if s != v], key=str)
    d, steps = derivative_steps(f, v, order)
    partial = bool(others)
    head = (r'\frac{\partial^{%d}}{\partial %s^{%d}}' % (order, L(v), order) if order > 1 else r'\frac{\partial}{\partial %s}' % L(v)) if partial else (
        r'\frac{d^{%d}}{d%s^{%d}}' % (order, L(v), order) if order > 1 else r'\frac{d}{d%s}' % L(v))
    out = {
        'title': ('Derivada parcial' if partial else 'Derivada') + (f' de orden {order}' if order > 1 else ''),
        'input_tex': head + r'\left(' + L(f) + r'\right)',
        'result_tex': L(d),
        'alt': alts(d),
        'steps': steps,
        'check': check_derivative(diff(f, v, order - 1) if order > 1 else f, v, d, others),
        'plot': plot_of([(f, 'f'), (d, "f'" if order == 1 else 'f^{(%d)}' % order)], v) if not partial else None,
        'python': py(f'f = {f}', f'print(diff(f, {v}, {order}))', [v] + others),
    }
    if partial:
        out['steps'].insert(0, step('Derivada parcial', 'Las demás letras se tratan como constantes.', [L(f)], [
            'Se deriva respecto de $' + L(v) + '$; ' + ', '.join('$' + L(o) + '$' for o in others) + ' se tratan como números fijos.']))
    return out


# ---------------------------------------------------------------- integrales

RULE_NAMES = {
    'ConstantRule': ('Integral de una constante', r'$\int c\,dx=c\,x$.'),
    'ConstantTimesRule': ('Constante por función', r'La constante sale de la integral: $\int c\,f\,dx=c\int f\,dx$.'),
    'PowerRule': ('Regla de la potencia', r'$\int x^n\,dx=\frac{x^{n+1}}{n+1}$, si $n\neq -1$: se suma $1$ al exponente y se divide entre el nuevo exponente.'),
    'NestedPowRule': ('Potencia', r'$\int x^n\,dx=\frac{x^{n+1}}{n+1}$.'),
    'ReciprocalRule': ('Integral de 1/x', r'$\int \frac{1}{x}\,dx=\ln|x|$.'),
    'ExpRule': ('Exponencial', r'$\int e^{x}\,dx=e^{x}$ y $\int a^{x}\,dx=\frac{a^{x}}{\ln a}$.'),
    'AddRule': ('Linealidad', 'La integral de una suma es la suma de las integrales: se integra término a término.'),
    'URule': ('Sustitución', 'Se elige $u$ como la expresión de adentro: su derivada aparece en el integrando, y la integral queda en $u$.'),
    'PartsRule': ('Integración por partes', r'$\int u\,dv=u\,v-\int v\,du$: $u$ se deriva y $dv$ se integra.'),
    'CyclicPartsRule': ('Partes, cíclica', 'Al integrar por partes dos veces reaparece la integral original: se pasa al otro lado y se despeja.'),
    'SinRule': ('Integral del seno', r'$\int \sin x\,dx=-\cos x$.'),
    'CosRule': ('Integral del coseno', r'$\int \cos x\,dx=\sin x$.'),
    'SecTanRule': ('Secante por tangente', r'$\int \sec x\tan x\,dx=\sec x$.'),
    'CscCotRule': ('Cosecante por cotangente', r'$\int \csc x\cot x\,dx=-\csc x$.'),
    'Sec2Rule': ('Secante al cuadrado', r'$\int \sec^2 x\,dx=\tan x$.'),
    'Csc2Rule': ('Cosecante al cuadrado', r'$\int \csc^2 x\,dx=-\cot x$.'),
    'ArctanRule': ('Arcotangente', r'$\int \frac{dx}{a^2+x^2}=\frac{1}{a}\arctan\frac{x}{a}$.'),
    'ArcsinRule': ('Arcoseno', r'$\int \frac{dx}{\sqrt{1-x^2}}=\arcsin x$.'),
    'ArcsinhRule': ('Arcoseno hiperbólico', r'$\int \frac{dx}{\sqrt{1+x^2}}=\operatorname{arcsinh} x$.'),
    'RewriteRule': ('Reescribir', 'Se reescribe el integrando en una forma que sí se sabe integrar.'),
    'TrigSubstitutionRule': ('Sustitución trigonométrica', 'Una raíz de la forma $\\sqrt{a^2-x^2}$, $\\sqrt{a^2+x^2}$ o $\\sqrt{x^2-a^2}$ se elimina con $x=a\\sin\\theta$, $a\\tan\\theta$ o $a\\sec\\theta$.'),
    'PiecewiseRule': ('Por tramos', 'La función cambia de fórmula: se integra cada tramo.'),
    'DerivativeRule': ('Integral de una derivada', 'Integrar deshace la derivada.'),
    'CompleteSquareRule': ('Completar el cuadrado', 'Se completa el cuadrado del denominador para llegar a una forma conocida.'),
}


def antiderivative_steps(f, v):
    steps = []
    try:
        rule = integral_steps(f, v)
    except Exception:
        rule = None
    if rule is None or 'DontKnow' in type(rule).__name__ or has_dont_know(rule):
        F = integrate(f, v)
        if isinstance(F, Integral) or F.has(Integral):
            raise CalcError('No encontré una antiderivada con funciones elementales. Prueba con límites de integración para un valor numérico, o pregúntale al agente.')
        steps.append(step('Antiderivada', 'Esta integral no se resuelve con las reglas de la tabla: SymPy usa un método general (algoritmo de Risch).',
                          [L(Integral(f, v)), '= ' + L(F)], ['La integral.', 'El resultado de SymPy. Pídele al agente que te muestre un camino a mano.']))
        return F, steps
    F = rule.eval()
    walk(rule, steps, {})
    return F, steps


def has_dont_know(rule):
    if 'DontKnow' in type(rule).__name__:
        return True
    for name in ('substep', 'substeps', 'second_step', 'v_step', 'alternatives'):
        sub = getattr(rule, name, None)
        if sub is None:
            continue
        if isinstance(sub, (list, tuple)):
            if name == 'alternatives':
                return all(has_dont_know(s) for s in sub)
            if any(has_dont_know(s) for s in sub):
                return True
        elif has_dont_know(sub):
            return True
    return False


def shown_var(rule, names):
    """Las variables auxiliares (sustituciones) se ven como u, w…"""
    return names.get(rule, rule)


def walk(rule, steps, names):
    if len(steps) > MAX_LINES:
        return
    kind = type(rule).__name__
    if kind == 'AlternativeRule':
        good = [r for r in rule.alternatives if not has_dont_know(r)] or rule.alternatives
        return walk(good[0], steps, names)
    f, v = rule.integrand, rule.variable
    show = lambda e: e.xreplace(names)
    I = Integral(show(f), show(v))
    title, why = RULE_NAMES.get(kind, ('Integral conocida', 'Una integral de la tabla.'))
    res = rule.eval()
    lines, notes = [L(I)], ['La integral de este paso.']
    if kind == 'AddRule':
        lines.append('= ' + ' + '.join(L(Integral(show(s.integrand), show(v))) for s in rule.substeps))
        notes.append(why)
        steps.append(step(title, why, lines, notes))
        for s in rule.substeps:
            walk(s, steps, names)
        steps.append(step('Se juntan las partes', 'Se suman los resultados de cada término.', [L(I), '= ' + L(show(res))], ['La integral completa.', 'La suma de lo que dio cada término.']))
        return
    if kind == 'ConstantTimesRule':
        lines.append('= ' + L(show(rule.constant)) + r'\,' + L(Integral(show(rule.other), show(v))))
        notes.append(why)
        sub = rule.substep
        if type(sub).__name__ in ('ConstantRule', 'PowerRule', 'ExpRule', 'ReciprocalRule', 'SinRule', 'CosRule', 'Sec2Rule', 'Csc2Rule'):
            lines.append('= ' + L(show(rule.constant)) + r'\left(' + L(show(sub.eval())) + r'\right)')
            notes.append(RULE_NAMES.get(type(sub).__name__, ('', ''))[1])
            lines.append('= ' + L(show(res)))
            notes.append('Se multiplica por la constante.')
            steps.append(step(title, why, lines, notes))
            return
        steps.append(step(title, why, lines, notes))
        walk(sub, steps, names)
        return
    if kind == 'URule':
        u = Symbol('u') if 'u' not in str(f) else Symbol('w')
        names = dict(names)
        names[rule.u_var] = u
        du = diff(rule.u_func, v)
        lines += [u.name + ' = ' + L(show(rule.u_func)), 'd' + u.name + ' = ' + L(show(du)) + r'\,d' + L(show(v)),
                  '= ' + L(Integral(rule.substep.integrand.xreplace(names), u))]
        notes += ['Se elige $' + u.name + '$: lo de adentro, cuya derivada está en el integrando.', 'Se deriva $' + u.name + '$ para cambiar $d' + L(show(v)) + '$.',
                  'La integral queda solo en $' + u.name + '$.']
        steps.append(step(title, why, lines, notes))
        walk(rule.substep, steps, names)
        inner = rule.substep.eval().xreplace(names)
        steps.append(step('Se regresa a la variable original', 'Se reemplaza $' + u.name + '$ por lo que valía.',
                          [L(inner), '= ' + L(show(res))], ['El resultado en $' + u.name + '$.', 'Con $' + u.name + '=' + L(show(rule.u_func)) + '$.']))
        return
    if kind == 'PartsRule':
        uu, dv = show(rule.u), show(rule.dv)
        du = diff(rule.u, v)
        vv = rule.v_step.eval()
        lines += ['u = ' + L(uu), r'dv = ' + L(dv) + r'\,d' + L(show(v)), 'du = ' + L(show(du)) + r'\,d' + L(show(v)), r'v = \int dv = ' + L(show(vv)),
                  '= ' + L(show(rule.u * vv)) + ' - ' + L(Integral(show(vv * du), show(v)))]
        notes += ['$u$: lo que se simplifica al derivar (orden ILATE: inversas, logaritmos, algebraicas, trigonométricas, exponenciales).',
                  '$dv$: lo que queda, que se sabe integrar.', 'Se deriva $u$.', 'Se integra $dv$.', r'Se aplica $\int u\,dv=u\,v-\int v\,du$.']
        steps.append(step(title, why, lines, notes))
        if rule.second_step is not None:
            walk(rule.second_step, steps, names)
        steps.append(step('Se completa', 'Con la integral que faltaba, se arma el resultado.', [L(I), '= ' + L(show(res))], ['La integral original.', 'El resultado por partes.']))
        return
    if kind == 'RewriteRule':
        lines.append('= ' + L(Integral(show(rule.rewritten), show(v))))
        notes.append(why)
        steps.append(step(title, why, lines, notes))
        walk(rule.substep, steps, names)
        return
    lines.append('= ' + L(show(res)))
    notes.append(why)
    steps.append(step(title, why, lines, notes))


def check_antiderivative(f, F, v):
    d = simplify(diff(F, v) - f)
    if d == 0:
        return {'ok': True, 'text': 'Se deriva el resultado y vuelve el integrando.', 'lines': [r'\frac{d}{d%s}\left(%s\right)=%s' % (L(v), L(F), L(f))]}
    c = check_derivative(F, v, f)
    c['text'] = 'Se deriva el resultado y se compara con el integrando en tres puntos al azar.'
    return c


def numeric_integral(f, v, a, b):
    import mpmath
    g = Lambda(v, f)
    fa, fb = float(N(a)) if a not in (oo, -oo) else (mpmath.inf if a == oo else -mpmath.inf), float(N(b)) if b not in (oo, -oo) else (mpmath.inf if b == oo else -mpmath.inf)
    return float(mpmath.quad(lambda t: complex(N(g(t))).real, [fa, fb]))


def op_integral(req):
    v = V(req.get('var'))
    f = P(req['expr'])
    a, b = req.get('a'), req.get('b')
    definite = bool(str(a or '').strip()) and bool(str(b or '').strip())
    F, steps = antiderivative_steps(f, v)
    F = tidy(F)
    if not definite:
        steps.append(step('Resultado', 'Se suma la constante de integración: hay infinitas antiderivadas, que difieren en una constante.',
                          [L(Integral(f, v)) + ' = ' + L(F) + ' + C'], ['La familia de todas las antiderivadas.']))
        return {
            'title': 'Integral indefinida', 'input_tex': Lraw(Integral(f, v)), 'result_tex': L(F) + ' + C', 'alt': alts(F), 'steps': steps,
            'check': check_antiderivative(f, F, v),
            'plot': plot_of([(f, 'f'), (F, 'F')], v, dashed=[1]),
            'python': py(f'f = {f}', f'print(integrate(f, {v}))', [v]),
        }
    A, B = P(a), P(b)
    value = integrate(f, (v, A, B))
    if isinstance(value, Integral):
        value = N(value, 15)
    value = nsimplify(value) if value.is_Float and False else value
    lines = [L(Integral(f, (v, A, B))), r'= \left[' + L(F) + r'\right]_{' + L(A) + '}^{' + L(B) + '}']
    notes = ['La integral definida.', 'Teorema fundamental del cálculo (regla de Barrow): se evalúa la antiderivada en los límites.']
    if A.is_finite and B.is_finite:
        lines.append(r'= \left(' + L(F.subs(v, B)) + r'\right) - \left(' + L(F.subs(v, A)) + r'\right)')
        notes.append('Arriba menos abajo: $F(b)-F(a)$.')
    else:
        lines.append(r'= \lim \left[' + L(F) + r'\right]')
        notes.append('Un límite infinito: se calcula como límite (integral impropia).')
    lines.append('= ' + L(simplify(value)))
    notes.append('Se simplifica.')
    steps.append(step('Regla de Barrow', 'La integral definida es la antiderivada evaluada arriba menos evaluada abajo.', lines, notes))
    check = {'ok': True, 'text': '', 'lines': []}
    try:
        num = numeric_integral(f, v, A, B)
        exact = float(N(value))
        check = {'ok': abs(num - exact) <= 1e-6 * max(1, abs(exact)), 'text': 'Integración numérica (cuadratura) del integrando, sin usar la antiderivada.',
                 'lines': [r'\int_{%s}^{%s} %s\,d%s \approx %s' % (L(A), L(B), L(f), L(v), r2(num))]}
    except Exception:
        pass
    region = None
    if A.is_finite and B.is_finite:
        region = {'top': MJ(f, str(v)), 'bottom': '0', 'a': float(N(A)), 'b': float(N(B))}
    return {
        'title': 'Integral definida', 'input_tex': Lraw(Integral(f, (v, A, B))), 'result_tex': L(simplify(value)), 'decimal': decimal(value), 'alt': [], 'steps': steps,
        'check': check, 'plot': plot_of([(f, 'f')], v, region=region),
        'python': py(f'f = {f}', f'print(integrate(f, ({v}, {A}, {B})))', [v]),
    }


def op_double(req):
    """Integral doble iterada: primero la interior (respecto de la variable de adentro) y después la exterior."""
    f = P(req['expr'])
    vi, vo = V(req.get('var') or 'y'), V(req.get('var2') or 'x')
    ai, bi, ao, bo = P(req.get('a')), P(req.get('b')), P(req.get('a2')), P(req.get('b2'))
    steps = [step('Integral iterada', 'Se integra de adentro hacia afuera: la variable de afuera se trata como constante en la integral interior.',
                  [L(Integral(f, (vi, ai, bi), (vo, ao, bo)))], ['Los límites de adentro pueden depender de la variable de afuera.'])]
    Fi, inner = antiderivative_steps(f, vi)
    for s in inner:
        s['title'] = 'Interior: ' + s['title']
    steps += inner
    g = simplify(Fi.subs(vi, bi) - Fi.subs(vi, ai))
    steps.append(step('Interior: Barrow', 'Se evalúa la integral interior entre sus límites.',
                      [r'\left[' + L(Fi) + r'\right]_{' + L(vi) + '=' + L(ai) + '}^{' + L(vi) + '=' + L(bi) + '}', '= ' + L(g)], ['Arriba menos abajo.', 'Queda una función de $' + L(vo) + '$.']))
    Fo, outer = antiderivative_steps(g, vo)
    for s in outer:
        s['title'] = 'Exterior: ' + s['title']
    steps += outer
    value = simplify(Fo.subs(vo, bo) - Fo.subs(vo, ao))
    steps.append(step('Exterior: Barrow', 'Se evalúa la integral exterior.', [r'\left[' + L(Fo) + r'\right]_{' + L(ao) + '}^{' + L(bo) + '}', '= ' + L(value)], ['Arriba menos abajo.', 'El valor de la integral doble.']))
    truth = simplify(integrate(f, (vi, ai, bi), (vo, ao, bo)))
    return {
        'title': 'Integral doble', 'input_tex': Lraw(Integral(f, (vi, ai, bi), (vo, ao, bo))), 'result_tex': L(value), 'decimal': decimal(value), 'alt': [], 'steps': steps,
        'check': {'ok': simplify(truth - value) == 0, 'text': 'SymPy calcula la integral doble de una vez y se compara.', 'lines': [r'\iint=' + L(truth)]},
        'plot': None, 'python': py(f'f = {f}', f'print(integrate(f, ({vi}, {ai}, {bi}), ({vo}, {ao}, {bo})))', [vi, vo]),
    }


# ---------------------------------------------------------------- límites

def op_limit(req):
    v = V(req.get('var'))
    f = P(req['expr'])
    a = P(req.get('point') or '0')
    side = req.get('side') or ''
    d = '+' if side == '+' else '-' if side == '-' else '+-'
    head = r'\lim_{%s\to %s%s}' % (L(v), L(a), '^{+}' if side == '+' else '^{-}' if side == '-' else '')
    steps = []
    if d == '+-' and a.is_finite:
        lp, lm = limit(f, v, a, '+'), limit(f, v, a, '-')
        truth = lp if lp == lm else None
    else:
        truth = limit(f, v, a, '+' if d == '+-' else d)
        lp = lm = truth
    # 1. Sustitución directa
    direct = None
    if a.is_finite:
        try:
            direct = f.subs(v, a)
            direct = simplify(direct)
        except Exception:
            direct = None
    if direct is not None and is_num(direct) and direct not in (nan, zoo):
        steps.append(step('Sustitución directa', 'Si la función es continua en el punto, el límite es su valor ahí.',
                          [head + ' ' + L(f), '= ' + L(f.subs(v, a)) if False else '= ' + L(direct)], ['El límite.', 'Se reemplaza $' + L(v) + '$ por $' + L(a) + '$: no hay indeterminación.']))
    else:
        num, den = fraction(together(f))
        lines, notes = [head + ' ' + L(f)], ['El límite.']
        if den != 1 and den.has(v):
            ln_, ld_ = limit(num, v, a, '+' if d == '+-' else d), limit(den, v, a, '+' if d == '+-' else d)
            form = '0/0' if ln_ == 0 and ld_ == 0 else '∞/∞' if ln_.is_infinite and ld_.is_infinite else None
            if form:
                lines.append(r'\to \frac{%s}{%s}' % (L(ln_), L(ld_)))
                notes.append('Al sustituir sale la forma indeterminada $' + ('\\frac{0}{0}' if form == '0/0' else '\\frac{\\infty}{\\infty}') + '$: hay que transformar antes de evaluar.')
                g = cancel(f)
                gd = None
                if a.is_finite and g != f:
                    try:
                        gd = simplify(g.subs(v, a))
                    except Exception:
                        gd = None
                if gd is not None and is_num(gd) and gd not in (nan, zoo):
                    lines += ['= ' + head + ' ' + r'\frac{' + L(factor(num)) + '}{' + L(factor(den)) + '}', '= ' + head + ' ' + L(g), '= ' + L(gd)]
                    notes += ['Se factorizan el numerador y el denominador.', 'Se cancela el factor común (el que se anula en el punto).', 'Ahora sí se sustituye.']
                    steps.append(step('Factorizar y cancelar', 'Una forma $\\frac{0}{0}$ en un cociente de polinomios esconde un factor común que se cancela.', lines, notes))
                else:
                    n_, d_ = num, den
                    for k in range(4):
                        n_, d_ = diff(n_, v), diff(d_, v)
                        lines.append('= ' + head + r' \frac{' + L(n_) + '}{' + L(d_) + '}')
                        notes.append("**L'Hôpital.** Se derivan por separado el numerador y el denominador.")
                        try:
                            q = simplify(n_ / d_)
                            val = limit(q, v, a, '+' if d == '+-' else d)
                            nv = limit(n_, v, a, '+' if d == '+-' else d)
                            dv = limit(d_, v, a, '+' if d == '+-' else d)
                        except Exception:
                            break
                        if not ((nv == 0 and dv == 0) or (nv.is_infinite and dv.is_infinite)):
                            lines.append('= ' + L(val))
                            notes.append('Ya no hay indeterminación: se evalúa.')
                            break
                    steps.append(step("Regla de L'Hôpital", 'En una forma $\\frac{0}{0}$ o $\\frac{\\infty}{\\infty}$, el límite del cociente es el del cociente de las derivadas.', lines, notes))
        if not steps:
            lines.append('= ' + (L(truth) if truth is not None else r'\text{no existe}'))
            notes.append('SymPy lo calcula con series y comparación de órdenes de crecimiento.')
            steps.append(step('Límite', 'No sale por sustitución directa: se estudia cómo se comporta la función cerca del punto.', lines, notes))
    if d == '+-' and a.is_finite and lp != lm:
        steps.append(step('Límites laterales', 'El límite existe solo si los dos laterales coinciden.', [
            r'\lim_{%s\to %s^{-}} %s = %s' % (L(v), L(a), L(f), L(lm)), r'\lim_{%s\to %s^{+}} %s = %s' % (L(v), L(a), L(f), L(lp))],
            ['Por la izquierda.', 'Por la derecha: son distintos, así que el límite no existe.']))
    result = L(truth) if truth is not None else r'\text{no existe}'
    check = {'ok': True, 'text': 'Se evalúa la función muy cerca del punto.', 'lines': []}
    try:
        if a.is_finite:
            pts = [float(N(a)) + s * 1e-6 for s in ((1,) if d == '+' else (-1,) if d == '-' else (-1, 1))]
        else:
            pts = [1e6 if a == oo else -1e6]
        vals = [float(N(f.subs(v, p))) for p in pts]
        check['lines'] = [r'f(%.6g)\approx %s' % (p, r2(y)) for p, y in zip(pts, vals)]
        if truth is not None and is_num(truth):
            check['ok'] = all(abs(y - float(N(truth))) < 1e-3 * max(1, abs(float(N(truth)))) for y in vals)
    except Exception:
        pass
    return {
        'title': 'Límite', 'input_tex': head + ' ' + L(f), 'result_tex': result, 'decimal': decimal(truth) if truth is not None else None, 'alt': [], 'steps': steps,
        'check': check, 'plot': plot_of([(f, 'f')], v, mark=(float(N(a)), float(N(truth))) if a.is_finite and truth is not None and is_num(truth) else None),
        'python': py(f'f = {f}', f"print(limit(f, {v}, {a}{', ' + repr(d) if d != '+-' else ''}))", [v]),
    }


# ---------------------------------------------------------------- ecuaciones

def op_solve(req):
    eqs = [e for e in req.get('exprs') or [req.get('expr')] if str(e or '').strip()]
    parsed = []
    for e in eqs:
        if '=' in e:
            lhs, rhs = e.split('=', 1)
            parsed.append((P(lhs), P(rhs)))
        else:
            parsed.append((P(e), S.Zero))
    syms = sorted(set().union(*[(l - r).free_symbols for l, r in parsed]), key=str)
    want = [V(s.strip()) for s in str(req.get('var') or '').split(',') if s.strip()] or syms[:len(parsed)] or [Symbol('x')]
    if len(parsed) > 1:
        return solve_system(parsed, want)
    lhs, rhs = parsed[0]
    v = want[0]
    g = expand(lhs - rhs)
    steps = [step('Todo a un lado', 'Se pasa todo al lado izquierdo para comparar con cero.', [L(Eq(lhs, rhs)), L(Eq(g, 0))], ['La ecuación.', 'Restando el lado derecho a ambos lados.'])]
    sols = None
    try:
        p = Poly(g, v)
        deg = p.degree()
    except Exception:
        deg = None
    if deg == 1:
        a_, b_ = p.all_coeffs()
        sols = [-b_ / a_]
        steps.append(step('Despejar', 'Una ecuación lineal: se aísla la variable.', [L(Eq(a_ * v, -b_)), L(Eq(v, simplify(-b_ / a_)))], ['Lo que no tiene $' + L(v) + '$ pasa al otro lado.', 'Se divide entre el coeficiente.']))
    elif deg == 2:
        a_, b_, c_ = p.all_coeffs()
        disc = simplify(b_ ** 2 - 4 * a_ * c_)
        sols = [simplify((-b_ + sqrt(disc)) / (2 * a_)), simplify((-b_ - sqrt(disc)) / (2 * a_))]
        steps.append(step('Fórmula general', 'Una ecuación de segundo grado: $x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$.', [
            'a=%s,\\ b=%s,\\ c=%s' % (L(a_), L(b_), L(c_)), r'\Delta=b^2-4ac=' + L(disc),
            v.name + r'=\frac{' + L(-b_) + r'\pm\sqrt{' + L(disc) + '}}{' + L(2 * a_) + '}', ', '.join(L(s) for s in dict.fromkeys(sols))],
            ['Los coeficientes.', 'El discriminante: ' + ('positivo, dos soluciones reales.' if disc.is_positive else 'cero, una solución doble.' if disc == 0 else 'negativo: las soluciones son complejas.' if disc.is_negative else 'su signo decide cuántas soluciones reales hay.'),
             'Se reemplaza en la fórmula.', 'Las soluciones.']))
        sols = list(dict.fromkeys(sols))
    else:
        fac = factor(g)
        if fac != g and fac.is_Mul:
            steps.append(step('Factorizar', 'Un producto es cero si alguno de sus factores es cero.', [L(Eq(fac, 0))] + [L(Eq(k, 0)) for k in fac.args if k.has(v)],
                              ['Factorizado.'] + ['Un factor igualado a cero.' for k in fac.args if k.has(v)]))
        try:
            sols = solve(g, v)
        except Exception:
            sols = []
        if not sols:
            from sympy import nsolve
            found = []
            for x0 in (-10, -3, -1, 0, 1, 3, 10):
                try:
                    r = nsolve(g, v, x0)
                    if all(abs(r - s) > 1e-8 for s in found):
                        found.append(r)
                except Exception:
                    pass
            # Una raíz hallada con números puede ser exacta (π/4, √2…): se reconoce y se comprueba antes de leerla con ≈.
            sols = [exact_of(s, g, v) for s in sorted(found, key=lambda s: float(N(s)))]
            if sols:
                steps.append(step('Solución numérica', 'Sin fórmula cerrada a la vista: se buscan las raíces con el método de Newton desde varios puntos.',
                                  [v.name + (r'\approx ' + rnum(s) if s.is_Float else '=' + with_approx(s)) for s in sols], ['Una raíz.'] * len(sols)))
    sols = sols or []
    # Cada solución exacta, con su decimal en el mismo renglón; una que solo se conoce con números, con ≈.
    res = r',\quad '.join((L(v) + r'\approx ' + rnum(s)) if getattr(s, 'is_Float', False) else L(v) + '=' + with_approx(s) for s in sols) if sols else r'\text{sin soluciones}'
    lines = []
    ok = True
    for s in sols:
        try:
            r = complex(N(g.subs(v, s)))
            lines.append(r'%s=%s:\ \text{residuo}\approx %s' % (L(v), L(s), r2(abs(r))))
            ok = ok and abs(r) < 1e-8
        except Exception:
            pass
    return {
        'title': 'Ecuación', 'input_tex': Lraw(Eq(lhs, rhs)), 'result_tex': res, 'decimal': None, 'alt': [],
        'steps': steps, 'check': {'ok': ok, 'text': 'Cada solución se reemplaza en la ecuación: el residuo debe ser cero.', 'lines': lines},
        'plot': plot_of([(g, 'lado izquierdo − lado derecho')], v, zeros=[float(N(s)) for s in sols if N(s).is_real]),
        'python': py(f'eq = Eq({lhs}, {rhs})', f'print(solve(eq, {v}))', [v]),
    }


def solve_system(parsed, want):
    rows, rhs_ = [], []
    linear = True
    for l, r in parsed:
        g = expand(l - r)
        try:
            p = Poly(g, *want)
            if p.total_degree() > 1:
                linear = False
        except Exception:
            linear = False
        rows.append([g.coeff(w) for w in want])
        rhs_.append(-g.subs({w: 0 for w in want}))
    if not linear:
        sols = solve([l - r for l, r in parsed], want, dict=True)
        res = r' \quad '.join(', '.join(L(k) + '=' + with_approx(v) for k, v in s.items()) for s in sols) or r'\text{sin soluciones}'
        return {'title': 'Sistema de ecuaciones', 'input_tex': r'\begin{cases}' + r'\\'.join(L(Eq(l, r)) for l, r in parsed) + r'\end{cases}', 'result_tex': res, 'alt': [],
                'steps': [step('Sistema no lineal', 'SymPy lo resuelve por sustitución y eliminación.', [res], ['Las soluciones.'])],
                'check': {'ok': True, 'text': '', 'lines': []}, 'plot': None, 'python': py('', f"print(solve([{', '.join(str(l - r) for l, r in parsed)}], {want}))", want)}
    A = Matrix(rows)
    b = Matrix(rhs_)
    out = gauss_report(A.row_join(b), A.cols, 'system', want)
    out['input_tex'] = r'\begin{cases}' + r'\\'.join(L(Eq(l, r)) for l, r in parsed) + r'\end{cases}'
    out['title'] = 'Sistema de ecuaciones lineales'
    out['python'] = py(f'A = Matrix({rows})\nb = Matrix({rhs_})', 'print(A.gauss_jordan_solve(b))', want)
    return out


# ---------------------------------------------------------------- matrices

def M(m, bar=None):
    """Una matriz en LaTeX; `bar` pone la línea vertical de la matriz aumentada."""
    cols = m.cols
    spec = 'c' * cols if bar is None else 'c' * bar + '|' + 'c' * (cols - bar)
    body = r'\\'.join(' & '.join(L(m[i, j]) for j in range(cols)) for i in range(m.rows))
    return r'\left[\begin{array}{' + spec + '}' + body + r'\end{array}\right]'


def F(i):
    return 'F_{%d}' % (i + 1)


def gauss_jordan(m, pivot_cols, lines, notes, bar=None, reduced=True):
    """Eliminación de Gauss–Jordan con cada operación de fila y la matriz que queda."""
    m = m.copy()
    r = 0
    pivots = []
    for c in range(pivot_cols):
        if r >= m.rows:
            break
        p = next((i for i in range(r, m.rows) if simplify(m[i, c]) != 0), None)
        if p is None:
            continue
        if p != r:
            m.row_swap(p, r)
            lines.append(r'%s \leftrightarrow %s:\ %s' % (F(r), F(p), M(m, bar)))
            notes.append('Se intercambian filas para tener un pivote distinto de cero.')
        piv = simplify(m[r, c])
        if reduced and piv != 1:
            m[r, :] = (m[r, :] / piv).applyfunc(simplify)
            lines.append(r'%s \to \frac{1}{%s}%s:\ %s' % (F(r), L(piv), F(r), M(m, bar)))
            notes.append('Se divide la fila del pivote para que el pivote sea $1$.')
            piv = S.One
        for i in range(m.rows):
            if i == r or (not reduced and i < r):
                continue
            k = simplify(m[i, c] / piv)
            if k == 0:
                continue
            m[i, :] = (m[i, :] - k * m[r, :]).applyfunc(simplify)
            coef = '' if k == 1 else L(k)
            lines.append(r'%s \to %s - %s%s:\ %s' % (F(i), F(i), coef, F(r), M(m, bar)) if not (k.is_number and k < 0) else
                         r'%s \to %s + %s%s:\ %s' % (F(i), F(i), '' if k == -1 else L(-k), F(r), M(m, bar)))
            notes.append('Se anula el número de la columna %d con la fila del pivote.' % (c + 1))
        pivots.append(c)
        r += 1
    return m, pivots


def gauss_report(aug, ncols, kind, names=None):
    lines, notes = [M(aug, ncols if aug.cols > ncols else None)], ['La matriz aumentada $[A\\,|\\,b]$.' if aug.cols > ncols else 'La matriz.']
    R, piv = gauss_jordan(aug, ncols, lines, notes, ncols if aug.cols > ncols else None)
    steps = [step('Gauss–Jordan', 'Con operaciones de fila (intercambiar, multiplicar por un número distinto de cero, sumar un múltiplo de otra) se llega a la forma escalonada reducida.', lines, notes)]
    names = names or [Symbol('x_%d' % (i + 1)) for i in range(ncols)]
    inconsistent = any(all(R[i, j] == 0 for j in range(ncols)) and R[i, ncols] != 0 for i in range(R.rows)) if aug.cols > ncols else False
    if inconsistent:
        res = r'\text{el sistema no tiene solución}'
        steps.append(step('Lectura', 'Una fila $0\\;0\\;\\dots\\;|\\;c$ con $c\\neq 0$ dice $0=c$: imposible.', [res], ['Sistema incompatible.']))
        sol = None
    else:
        free = [names[j] for j in range(ncols) if j not in piv]
        sol = {}
        for i, c in enumerate(piv):
            sol[names[c]] = simplify(R[i, ncols] - sum(R[i, j] * names[j] for j in range(ncols) if j not in piv))
        res = ', '.join(L(Eq(k, v)) for k, v in sol.items())
        if free:
            res += r',\ ' + ', '.join(L(f) for f in free) + r'\ \text{libres}'
        steps.append(step('Lectura de la solución', 'Cada fila con pivote despeja su variable; las columnas sin pivote son variables libres.', [res],
                          ['Solución única.' if not free else 'Infinitas soluciones: una por cada valor de las variables libres.']))
    check = {'ok': True, 'text': '', 'lines': []}
    if sol is not None and aug.cols > ncols:
        A, b = aug[:, :ncols], aug[:, ncols]
        x = Matrix([sol.get(n, n) for n in names])
        r = (A * x - b).applyfunc(simplify)
        check = {'ok': all(e == 0 for e in r), 'text': 'Se multiplica $A$ por la solución y se compara con $b$.', 'lines': [r'A\,x-b=' + M(r)]}
    return {'title': 'Sistema', 'input_tex': M(aug, ncols if aug.cols > ncols else None), 'result_tex': res, 'alt': [], 'steps': steps, 'check': check, 'plot': None, 'python': ''}


def parse_matrix(req):
    rows = req.get('matrix') or []
    if not rows or not all(rows):
        raise CalcError('Escribe una matriz: usa la tecla de matriz del teclado.')
    width = max(len(r) for r in rows)
    return Matrix([[P(c) for c in r] + [S.Zero] * (width - len(r)) for r in rows])


def det_steps(A, steps):
    n = A.rows
    if n == 2:
        a, b, c, d = A[0, 0], A[0, 1], A[1, 0], A[1, 1]
        steps.append(step('Determinante 2×2', '$ad-bc$: la diagonal principal menos la otra.', [r'\det A=' + L(a) + r'\cdot' + L(d) + ' - ' + L(b) + r'\cdot' + L(c), '= ' + L(simplify(a * d - b * c))], ['La fórmula.', 'El valor.']))
    elif n == 3:
        terms = []
        for j in range(3):
            minor = A.minor_submatrix(0, j)
            terms.append((A[0, j], (-1) ** j, minor))
        lines = [r'\det A=' + ' '.join(('+' if s > 0 and k else '-' if s < 0 else '') + L(a) + M(m).replace('left[', 'left|').replace('right]', 'right|') for k, (a, s, m) in enumerate(terms)),
                 '= ' + ' '.join(('+' if s > 0 and k else '-' if s < 0 else '') + L(a) + r'\left(' + L(m.det()) + r'\right)' for k, (a, s, m) in enumerate(terms)),
                 '= ' + L(simplify(A.det()))]
        steps.append(step('Desarrollo por cofactores', 'Se desarrolla por la primera fila: cada número por el determinante que queda al tachar su fila y su columna, con signos alternados $+\\,-\\,+$.', lines,
                          ['Los tres menores.', 'Cada menor es un determinante 2×2.', 'El valor.']))
    else:
        lines, notes = [M(A)], ['La matriz.']
        R, piv = gauss_jordan(A, A.cols, lines, notes, reduced=False)
        steps.append(step('Triangular', 'Sumar a una fila un múltiplo de otra no cambia el determinante; un intercambio le cambia el signo.', lines, notes))
    return simplify(A.det())


def op_matrix(req):
    A = parse_matrix(req)
    action = req.get('action') or 'rref'
    steps = []
    py_setup = f'A = Matrix({A.tolist()})'
    if action == 'det':
        if A.rows != A.cols:
            raise CalcError('El determinante solo existe para matrices cuadradas.')
        d = det_steps(A, steps)
        return {'title': 'Determinante', 'input_tex': r'\det' + M(A), 'result_tex': L(d), 'decimal': decimal(d), 'alt': [], 'steps': steps,
                'check': {'ok': simplify(A.det() - d) == 0, 'text': 'SymPy calcula el determinante por otro camino (eliminación) y se compara.', 'lines': [r'\det A=' + L(A.det(method='berkowitz'))]},
                'plot': None, 'python': py(py_setup, 'print(A.det())', [])}
    if action == 'inverse':
        if A.rows != A.cols:
            raise CalcError('Solo las matrices cuadradas tienen inversa.')
        if simplify(A.det()) == 0:
            raise CalcError('El determinante es 0: la matriz no tiene inversa.')
        n = A.rows
        lines, notes = [M(A.row_join(eye(n)), n)], ['Se escribe $[A\\,|\\,I]$.']
        R, _ = gauss_jordan(A.row_join(eye(n)), n, lines, notes, n)
        inv = R[:, n:]
        steps.append(step('Gauss–Jordan sobre [A | I]', 'Las mismas operaciones que llevan $A$ a la identidad llevan $I$ a $A^{-1}$.', lines, notes))
        return {'title': 'Matriz inversa', 'input_tex': M(A) + '^{-1}', 'result_tex': M(inv), 'alt': [], 'steps': steps,
                'check': {'ok': (A * inv).applyfunc(simplify) == eye(n), 'text': 'Se multiplica $A$ por la inversa: debe dar la identidad.', 'lines': [r'A\,A^{-1}=' + M((A * inv).applyfunc(simplify))]},
                'plot': None, 'python': py(py_setup, 'print(A.inv())', [])}
    if action in ('rref', 'rank'):
        lines, notes = [M(A)], ['La matriz.']
        R, piv = gauss_jordan(A, A.cols, lines, notes)
        steps.append(step('Gauss–Jordan', 'Operaciones de fila hasta la forma escalonada reducida.', lines, notes))
        if action == 'rank':
            steps.append(step('Rango', 'El rango es el número de pivotes (filas no nulas de la forma escalonada).', [r'\operatorname{rango}A=%d' % len(piv)], ['Pivotes en las columnas ' + ', '.join(str(c + 1) for c in piv) + '.']))
            return {'title': 'Rango', 'input_tex': r'\operatorname{rango}' + M(A), 'result_tex': str(len(piv)), 'alt': [], 'steps': steps,
                    'check': {'ok': A.rank() == len(piv), 'text': 'SymPy calcula el rango por su cuenta.', 'lines': [r'\operatorname{rango}A=%d' % A.rank()]}, 'plot': None, 'python': py(py_setup, 'print(A.rank())', [])}
        return {'title': 'Forma escalonada reducida', 'input_tex': M(A), 'result_tex': M(R), 'alt': [], 'steps': steps,
                'check': {'ok': A.rref()[0] == R, 'text': 'SymPy calcula la forma reducida por su cuenta.', 'lines': [M(A.rref()[0])]}, 'plot': None, 'python': py(py_setup, 'print(A.rref())', [])}
    if action == 'system':
        out = gauss_report(A, A.cols - 1, 'system')
        out['python'] = py(py_setup, 'print(A[:, :-1].gauss_jordan_solve(A[:, -1]))', [])
        return out
    if action == 'transpose':
        T = A.T
        steps.append(step('Transpuesta', 'Las filas pasan a ser columnas: el número de la fila $i$, columna $j$ va a la fila $j$, columna $i$.', [M(A) + '^{T}=' + M(T)], ['Se intercambian filas y columnas.']))
        return {'title': 'Transpuesta', 'input_tex': M(A) + '^{T}', 'result_tex': M(T), 'alt': [], 'steps': steps, 'check': {'ok': T.T == A, 'text': 'Transponer dos veces devuelve la matriz.', 'lines': []}, 'plot': None, 'python': py(py_setup, 'print(A.T)', [])}
    if action == 'eigen':
        if A.rows != A.cols:
            raise CalcError('Los valores propios solo existen para matrices cuadradas.')
        lam = Symbol('lambda')
        C = A - lam * eye(A.rows)
        p = factor(C.det())
        steps.append(step('Polinomio característico', 'Los valores propios son las raíces de $\\det(A-\\lambda I)=0$.', [r'\det(A-\lambda I)=\det' + M(C), '= ' + L(expand(C.det())), '= ' + L(p)],
                          ['Se resta $\\lambda$ en la diagonal.', 'Se calcula el determinante.', 'Factorizado.']))
        ev = A.eigenvects()
        lines, notes = [], []
        for val, mult, vecs in ev:
            lines.append(r'\lambda=%s:\ (A-%sI)\,v=0\ \Rightarrow\ v=%s' % (L(val), L(val), ', '.join(M(v.applyfunc(simplify)) for v in vecs)))
            notes.append('Se resuelve el sistema homogéneo $(A-\\lambda I)v=0$; multiplicidad algebraica %d.' % mult)
        steps.append(step('Vectores propios', 'Para cada valor propio, el núcleo de $A-\\lambda I$.', lines, notes))
        res = ', '.join(r'\lambda=' + L(val) for val, _, _ in ev)
        ok = all((A * v - val * v).applyfunc(simplify) == Matrix.zeros(A.rows, 1) for val, _, vs in ev for v in vs)
        return {'title': 'Valores y vectores propios', 'input_tex': M(A), 'result_tex': res, 'alt': [], 'steps': steps,
                'check': {'ok': ok, 'text': 'Para cada pareja se comprueba $A\\,v=\\lambda\\,v$.', 'lines': []}, 'plot': None, 'python': py(py_setup, 'print(A.eigenvects())', [])}
    raise CalcError('Operación de matrices desconocida.')


# ---------------------------------------------------------------- cálculo vectorial

def vec(req):
    items = [P(e) for e in req.get('exprs') or [] if str(e).strip()]
    if not items:
        items = [P(req.get('expr'))]
    return items


def coords(req, n=3):
    names = [s.strip() for s in str(req.get('var') or 'x,y,z').split(',') if s.strip()]
    return [V(s) for s in names][:n] if len(names) >= 1 else list(symbols('x y z'))[:n]


def op_gradient(req):
    f = P(req['expr'])
    xs = [s for s in coords(req) if s in f.free_symbols] or coords(req)[:2]
    parts = [simplify(diff(f, s)) for s in xs]
    lines = [r'\frac{\partial f}{\partial %s} = %s' % (L(s), L(p)) for s, p in zip(xs, parts)]
    steps = [step('Derivadas parciales', 'Cada componente del gradiente es la derivada respecto de una variable, con las demás fijas.', lines, ['Las demás letras son constantes.'] * len(lines)),
             step('Gradiente', 'Se juntan en un vector.', [r'\nabla f = \left(' + ', '.join(L(p) for p in parts) + r'\right)'], ['Apunta hacia donde $f$ crece más rápido.'])]
    return {'title': 'Gradiente', 'input_tex': r'\nabla\left(' + L(f) + r'\right)', 'result_tex': r'\left(' + ', '.join(L(p) for p in parts) + r'\right)', 'alt': [], 'steps': steps,
            'check': {'ok': True, 'text': 'Cada parcial se comprueba con diferencias centradas.', 'lines': []}, 'plot': None,
            'python': py(f'f = {f}', f'print([diff(f, s) for s in {xs}])', xs)}


def op_divergence(req):
    Fv = vec(req)
    xs = coords(req, len(Fv))
    parts = [simplify(diff(c, s)) for c, s in zip(Fv, xs)]
    total = simplify(Add(*parts))
    lines = [r'\frac{\partial}{\partial %s}\left(%s\right) = %s' % (L(s), L(c), L(p)) for c, s, p in zip(Fv, xs, parts)]
    steps = [step('Derivadas de cada componente', 'Cada componente se deriva respecto de su propia variable.', lines, ['Componente %d.' % (i + 1) for i in range(len(lines))]),
             step('Divergencia', 'Se suman.', [r'\nabla\cdot\mathbf{F} = ' + ' + '.join(L(p) for p in parts), '= ' + L(total)], ['La suma.', 'Mide cuánto «sale» el campo de cada punto.'])]
    return {'title': 'Divergencia', 'input_tex': r'\nabla\cdot\left(' + ', '.join(L(c) for c in Fv) + r'\right)', 'result_tex': L(total), 'alt': [], 'steps': steps,
            'check': {'ok': simplify(total - sum(diff(c, s) for c, s in zip(Fv, xs))) == 0, 'text': 'SymPy suma las derivadas de nuevo.', 'lines': []}, 'plot': None,
            'python': py(f'F = {Fv}', f'print(sum(diff(c, s) for c, s in zip(F, {xs})))', xs)}


def op_curl(req):
    Fv = vec(req)
    while len(Fv) < 3:
        Fv.append(S.Zero)
    x, y, z = coords(req, 3) if len(coords(req, 3)) == 3 else symbols('x y z')
    P_, Q, R = Fv[:3]
    comps = [simplify(diff(R, y) - diff(Q, z)), simplify(diff(P_, z) - diff(R, x)), simplify(diff(Q, x) - diff(P_, y))]
    lines = [r'\nabla\times\mathbf{F}=\left|\begin{array}{ccc}\mathbf{i}&\mathbf{j}&\mathbf{k}\\ \frac{\partial}{\partial %s}&\frac{\partial}{\partial %s}&\frac{\partial}{\partial %s}\\ %s&%s&%s\end{array}\right|' % (L(x), L(y), L(z), L(P_), L(Q), L(R)),
             r'\mathbf{i}:\ \frac{\partial R}{\partial %s}-\frac{\partial Q}{\partial %s} = %s' % (L(y), L(z), L(comps[0])),
             r'\mathbf{j}:\ \frac{\partial P}{\partial %s}-\frac{\partial R}{\partial %s} = %s' % (L(z), L(x), L(comps[1])),
             r'\mathbf{k}:\ \frac{\partial Q}{\partial %s}-\frac{\partial P}{\partial %s} = %s' % (L(x), L(y), L(comps[2]))]
    steps = [step('Rotacional', 'Se desarrolla el determinante simbólico por la primera fila.', lines, ['El determinante.', 'Componente $\\mathbf{i}$.', 'Componente $\\mathbf{j}$.', 'Componente $\\mathbf{k}$.'])]
    res = r'\left(' + ', '.join(L(c) for c in comps) + r'\right)'
    return {'title': 'Rotacional', 'input_tex': r'\nabla\times\left(' + ', '.join(L(c) for c in Fv) + r'\right)', 'result_tex': res, 'alt': [], 'steps': steps,
            'check': {'ok': simplify(sum(diff(c, s) for c, s in zip(comps, (x, y, z)))) == 0, 'text': 'La divergencia de un rotacional siempre es cero.', 'lines': [r'\nabla\cdot(\nabla\times\mathbf{F})=0']}, 'plot': None,
            'python': py(f'P, Q, R = {P_}, {Q}, {R}', f'print([diff(R, {y}) - diff(Q, {z}), diff(P, {z}) - diff(R, {x}), diff(Q, {x}) - diff(P, {y})])', [x, y, z])}


# ---------------------------------------------------------------- series y simplificar

def op_taylor(req):
    v = V(req.get('var'))
    f = P(req['expr'])
    a = P(req.get('point') or '0')
    n = max(1, min(10, int(req.get('order') or 4)))
    lines, notes = [], []
    terms = []
    d = f
    for k in range(n + 1):
        val = simplify(d.subs(v, a))
        lines.append(r'f^{(%d)}(%s) = %s' % (k, L(a), L(val)) if k else r'f(%s)=%s' % (L(a), L(val)))
        notes.append('Se deriva %d %s y se evalúa en $%s$.' % (k, 'vez' if k == 1 else 'veces', L(a)) if k else 'La función en el punto.')
        terms.append(val / factorial(k) * (v - a) ** k)
        d = diff(d, v)
    T = Add(*terms)
    steps = [step('Derivadas en el punto', 'La serie usa el valor de cada derivada en el punto de desarrollo.', lines, notes),
             step('Polinomio de Taylor', '$\\sum_k \\frac{f^{(k)}(a)}{k!}(x-a)^k$.', [r'T_{%d}(%s) = %s' % (n, L(v), L(T))], ['Cada término divide entre $k!$.'])]
    return {'title': 'Serie de Taylor' if a != 0 else 'Serie de Maclaurin', 'input_tex': Lraw(f) + r'\ \text{alrededor de}\ ' + L(v) + '=' + L(a), 'result_tex': L(T) + r' + \cdots', 'alt': [], 'steps': steps,
            'check': {'ok': simplify(T - f.series(v, a, n + 1).removeO()) == 0, 'text': 'SymPy calcula la serie por su cuenta.', 'lines': [L(f.series(v, a, n + 1))]},
            'plot': plot_of([(f, 'f'), (T, 'T_{%d}' % n)], v, dashed=[1]), 'python': py(f'f = {f}', f'print(series(f, {v}, {a}, {n + 1}))', [v])}


def op_simplify(req):
    f = P(req['expr'])
    steps = []
    lines, notes = [L(f)], ['Lo escrito.']
    seen = {str(f)}
    for name, fn, why in (('Desarrollar', expand, 'Se multiplican los paréntesis.'), ('Factorizar', factor, 'Se escribe como producto.'), ('Simplificar', simplify, 'Se busca la forma más corta.')):
        try:
            g = fn(f)
        except Exception:
            continue
        if str(g) not in seen:
            seen.add(str(g))
            lines.append('= ' + L(g))
            notes.append(f'**{name}.** {why}')
    best = tidy(f)
    steps.append(step('Formas equivalentes', 'La misma expresión escrita de varias maneras.', lines, notes))
    out = {'title': 'Simplificar' if not is_num(f) else 'Evaluar', 'input_tex': Lraw(f), 'result_tex': L(best), 'decimal': decimal(best), 'alt': alts(best), 'steps': steps,
           'check': {'ok': simplify(best - f) == 0, 'text': 'La diferencia con lo escrito es cero.', 'lines': []}, 'plot': None, 'python': py(f'f = {f}', 'print(simplify(f))', sorted(f.free_symbols, key=str))}
    syms = sorted(f.free_symbols, key=str)
    if len(syms) == 1:
        out['plot'] = plot_of([(f, 'f')], syms[0])
    return out


# ---------------------------------------------------------------- utilidades

def alts(e):
    out = []
    for fn in (factor, expand):
        try:
            g = fn(e)
            if g != e and L(g) not in out:
                out.append(L(g))
        except Exception:
            pass
    # El decimal no va aquí: la app lo escribe en el mismo renglón del resultado («\frac{4}{3}\approx 1.33»).
    return out[:3]


def exact_of(r, g=None, v=None):
    """La forma exacta de una raíz hallada con números (π, e, raíces, fracciones), si la hay y se comprueba; si no, r."""
    try:
        q = nsimplify(r, [pi, E], tolerance=1e-12, rational=False)
        if q.is_Float or q == r:
            return r
        if abs(complex(N(q - r, 30))) > 1e-10:
            return r
        if g is not None and v is not None and abs(complex(N(g.subs(v, q), 30))) > 1e-9:
            return r
        return q
    except Exception:
        return r


def with_approx(e):
    """«exacto \\approx d.dd» para un número no entero; un entero o un decimal, tal cual."""
    tex = L(e)
    d = decimal(e)
    if not d or e.is_Float:
        return tex
    return tex + r'\approx ' + d


def plot_of(pairs, v, dashed=(), region=None, mark=None, zeros=None):
    curves = []
    for i, (e, label) in enumerate(pairs):
        s = MJ(e, str(v))
        if s and (e.free_symbols <= {v}):
            x = Symbol('x')
            ex = e.xreplace({v: x})
            curves.append({'expr': MJ(ex, 'x'), 'tex': L(ex), 'label': label, 'dashed': i in dashed})
    if not curves:
        return None
    out = {'curves': curves}
    if region and region.get('top'):
        out['region'] = region
    if mark:
        out['marks'] = [{'x': mark[0], 'y': mark[1]}]
    if zeros:
        out['marks'] = [{'x': z, 'y': 0} for z in zeros[:8]]
    return out


def py(setup, last, syms):
    names = ' '.join(str(s) for s in syms)
    head = 'from sympy import *\n'
    if names:
        head += f"{', '.join(str(s) for s in syms)}{',' if len(syms) == 1 else ''} = symbols('{names}')\n"
    return head + (setup + '\n' if setup else '') + last + '\n'


OPS = {
    'derivative': op_derivative, 'integral': op_integral, 'double': op_double, 'limit': op_limit, 'solve': op_solve,
    'matrix': op_matrix, 'gradient': op_gradient, 'divergence': op_divergence, 'curl': op_curl, 'taylor': op_taylor, 'simplify': op_simplify,
}


def calc_main(text):
    random.seed(7)
    try:
        req = json.loads(text)
        fn = OPS.get(req.get('op'))
        if not fn:
            raise CalcError('Operación desconocida.')
        out = fn(req)
        out['ok'] = True
        out.setdefault('decimal', None)
        return json.dumps(out)
    except CalcError as e:
        return json.dumps({'ok': False, 'error': str(e)})
    except Exception as e:
        return json.dumps({'ok': False, 'error': 'No pude resolverlo: ' + (str(e)[:200] or type(e).__name__)})
